import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { CredentialsSignin } from "next-auth";
import bcrypt from "bcryptjs";
import { db } from "./db";
import { rateLimitAsync } from "./ratelimit";
import { verifySecondFactor } from "./twofa";
import { loginPayloadSchema } from "./validations/validation.server";
import clientIp from "./getIp";



// Kòd sa yo parèt nan URL la → yo pa dwe janm di si se imèl la oswa modpas la ki pa bon.
export class InvalidCredentials extends CredentialsSignin { code = "invalid_credentials"; }
export class RateLimited extends CredentialsSignin { code = "rate_limited"; }
export class TwoFactorRequired extends CredentialsSignin { code = "2fa_required"; }   // sèlman APRE bon modpas
export class InvalidTwoFactor extends CredentialsSignin { code = "invalid_2fa"; }



const WINDOW = 15 * 60_000;
const DUMMY = "$2b$12$C6UzMDM.H6dfI/f/IKcEeO5Gq3S0a7cX0h1F8Y6n8l5J8m1vQ9b2e"
export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt", maxAge: 60 * 60 * 8 },

  pages: { signIn: "/login" },

  logger: {
    error(error) {
      // Move modpas, kòd 2FA… se konpòtman nòmal: pa ekri stack trace a.
      if (error instanceof CredentialsSignin) {
        // Kenbe sèlman ka ki ka itil pou siveyans (atak brute-force).
        if (error.code === "rate_limited") console.warn("[auth] rate limited");
        return;
      }
      // Vrè erè (konfig, DB…): Auth.js vlope erè orijinal la nan `cause.err` (egz. CallbackRouteError).
      const cause = (error.cause as { err?: unknown } | undefined)?.err ?? error.cause;
      console.error(`[auth][error] ${(error as { type?: string }).type ?? error.name}`, cause instanceof Error ? cause.stack : error.stack);
    }
  },


  providers: [Credentials({
    async authorize(raw, request) {
      const parsed = loginPayloadSchema.safeParse(raw);

      if (!parsed.success) throw new InvalidCredentials();

      const email = parsed.data.email.toLowerCase();

      const [byEmail, byIp] = await Promise.all([
        rateLimitAsync("login:" + email, 10, WINDOW),
        rateLimitAsync("login-ip:" + clientIp(request.headers), 30, WINDOW),       // kont "password spraying"
      ]);

      if (!byEmail || !byIp) throw new RateLimited();

      const user = await db.user.findUnique({ where: { email } });
      const ok = await bcrypt.compare(parsed.data.password, user?.password ?? DUMMY);

      if (!user || !ok || !user.active) throw new InvalidCredentials();

      if (user.totpEnabled) {
        if (!parsed.data.code) throw new TwoFactorRequired();
        if (!(await verifySecondFactor(user, parsed.data.code))) throw new InvalidTwoFactor();
      }
      return { id: user.id, name: user.name, email: user.email };
    },
  })],
  callbacks: {
    jwt({ token, user }) { if (user) token.uid = user.id; return token; },
    session({ session, token }) { if (token.uid) (session.user as any).id = token.uid as string; return session; },
  },
});
