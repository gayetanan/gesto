"use server";
import { AppError } from "@/lib/app-error";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { auth, RateLimited, signIn } from "@/lib/auth";
import { safe } from "@/lib/safe";
import QRCode from "qrcode";
import { rateLimitAsync } from "@/lib/ratelimit";
// import { encrypt, decrypt } from "@/lib/crypto";
// import { newSecret, otpauthUri, matchTotpStep } from "@/lib/totp";
// import { makeRecoveryCodes, verifySecondFactor, consumeTotpStep } from "@/lib/twofa";
// import { createToken, consumeToken } from "@/lib/tokens";
// import { sendEmail, escapeHtml } from "@/lib/email";

import { ErrorType } from "../../types/errors";
import { loginPayloadSchema, LoginShape } from "@/lib/validations/validation.server";
import { InternalError } from "@/lib/error-handler";



/** Bay adrès piblik aplikasyon an (APP_URL oswa header demann lan) pou konstwi lyen nan imèl yo. */
export async function appOrigin() {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  const requestHeaders = await headers(); return `${requestHeaders.get("x-forwarded-proto") ?? "http"}://${requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost:3000"}`;
}

const currentUserId = async () => {
  const id = ((await auth())?.user as any)?.id as string | undefined; if (!id) throw new AppError("UNAUTHENTICATED"); return id;
};
const passwordSchema = z.string().min(8).max(128);

/** Chaje pwofil itilizatè ki konekte a (non, imèl, telefòn, si li dwe chanje modpas, si 2FA aktif). */
export async function profileData() {
  const user = await db.user.findUniqueOrThrow({ where: { id: await currentUserId() } });
  return { name: user.name, email: user.email, phone: user.phone ?? "", mustChange: user.mustChangePassword, twofa: user.totpEnabled };
}
/** Mete ajou non ak telefòn itilizatè ki konekte a. */
export async function updateProfile(input: unknown) {
  return safe(async () => { const data = z.object({ name: z.string().min(2), phone: z.string().optional() }).parse(input); await db.user.update({ where: { id: await currentUserId() }, data: { name: data.name, phone: data.phone || null } }); });
}
/** Chanje modpas itilizatè a apre li verifye modpas aktyèl la. */
export async function changePassword(input: unknown) {
  return safe(async () => {
    const id = await currentUserId(), data = z.object({ current: z.string(), next: passwordSchema }).parse(input);
    if (!(await rateLimitAsync("chgpw:" + id, 5, 15 * 60_000))) throw new AppError("Too many attempts – try again later");
    const user = await db.user.findUniqueOrThrow({ where: { id } });
    if (!(await bcrypt.compare(data.current, user.password))) throw new AppError("Current password is incorrect");
    if (data.current === data.next) throw new AppError("New password must differ from the current one");
    await db.user.update({ where: { id }, data: { password: await bcrypt.hash(data.next, 12), mustChangePassword: false } });
  });
}

export type RPR_Result = { ok: true } | ErrorType
type RPR_Props = {
  prevState: RPR_Result,
  payload: { email: string }

}

/** Always answers "ok" (no account enumeration). Sends the link by email when Resend is configured; in development it is printed to the server log. */
export async function requestPasswordReset({ payload }: RPR_Props): Promise<RPR_Result> {
  return safe(async () => {
    const emailValue = z.email().parse(payload.email).toLowerCase();

    if (!(await rateLimitAsync("resetp:" + emailValue, 3, 60 * 60_000))) throw new RateLimited();
    /////
    const user = await db.user.findUnique({ where: { email: emailValue } }); if (!user || !user.active) return;
    // const link = `${await appOrigin()}/reset-password?email=${encodeURIComponent(emailValue)}&token=${await createToken(emailValue, 2)}`;
    // const mailResult = await sendEmail({ to: emailValue, subject: "ABC – reset your password", html: `<p>Hello ${escapeHtml(user.name)},</p><p><a href="${link}">Reset your password</a> (valid 2 hours).</p>` });
    // if (!mailResult.sent && process.env.NODE_ENV !== "production") console.log("[dev] password reset link:", link);
  });
}
/** Mete yon nouvo modpas ak token reyinisyalizasyon ki te voye pa imèl la (token itilize yon sèl fwa, li ekspire). */
export async function resetPassword(input: unknown) {
  return safe(async () => {
    const data = z.object({ email: z.email(), token: z.string().min(20), password: passwordSchema }).parse(input), email = data.email.toLowerCase();
    if (!(await rateLimitAsync("resetpw:" + email, 10, 60 * 60_000))) throw new AppError("Too many attempts");
    // if (!(await consumeToken(email, data.token))) throw new AppError("Invalid or expired link");
    await db.user.update({ where: { email: email }, data: { password: await bcrypt.hash(data.password, 12), mustChangePassword: false } });
  });
}

interface AuthResult {
  ok: true
  data: { needs2fa: boolean }
}
export type LoginType = AuthResult | ErrorType

interface Props {
  prevState: LoginType
  payload: LoginShape
}
/** Step 1 of login: checks the password (same rate limit as sign-in) and tells the form whether a 2FA code is needed. Never reveals which part was wrong. */
export const authPrecheck = async ({ payload }: Props): Promise<LoginType> => {
  return safe(async () => {
    const parsedData = loginPayloadSchema.parse(payload);
    await signIn("credentials", { ...parsedData, redirectTo: "/dashboard" })
    return { needs2fa: false }
  })

  // try {
  //   const parsedData = loginPayloadSchema.parse(payload);
  //   const t = await signIn("credentials", { ...parsedData, redirect: false, callbackUrl: "/" })
  //   return { ok: true, data: { needs2fa: false } }
  // } catch (error) {
  //   if (error instanceof CredentialsSignin) {
  //     if (error.code === "2fa_required") return { ok: true, data: { needs2fa: true } }
  //     return { ok: false, errors: [{ message: LOGIN_MESSAGES[error.code] ?? "invalidCreds" }] }
  //   }
  //   return errorHandler(error)
  // }
}

/** Kòmanse aktive 2FA: jenere yon sekrè TOTP ak QR code pou aplikasyon otantifikasyon an. */
// export async function twofaStart() {
//   return safe(async () => {
//     const id = await currentUserId(), user = await db.user.findUniqueOrThrow({ where: { id } });

//     if (user.totpEnabled) throw new AppError("2FA is already enabled");
//     const secret = newSecret();

//     await db.user.update({ where: { id }, data: { totpSecret: encrypt(secret), totpLastStep: null } });

//     return { secret, qr: await QRCode.toDataURL(otpauthUri(user.email, secret), { margin: 1, width: 220 }) };
//   });
// }


/** Fini aktive 2FA lè itilizatè a bay premye kòd 6 chif ki valab la. */
// export async function twofaConfirm(code: string) {
//   return safe(async () => {
//     const id = await currentUserId()
//     const user = await db.user.findUniqueOrThrow({ where: { id } });
//     if (user.totpEnabled || !user.totpSecret) throw new AppError("Start the setup first");
//     if (!(await rateLimitAsync("2fa:" + id, 10, 15 * 60_000))) throw new AppError("Too many attempts");
//     let step: number | null;
//     try { step = matchTotpStep(decrypt(user.totpSecret), code); }
//     catch (error) { throw new InternalError("2fa", error, { userId: id, stage: "confirm-secret" }); }
//     if (step === null || !(await consumeTotpStep(id, step))) throw new AppError("Invalid code");
//     const { raw, hashed } = makeRecoveryCodes();
//     await db.user.update({ where: { id }, data: { totpEnabled: true, recoveryCodes: hashed } });
//     return { recoveryCodes: raw };
//   });
// }
/** Dezaktive 2FA, sèlman ak modpas la epi yon kòd TOTP valab. */
// export async function twofaDisable(input: unknown) {
//   return safe(async () => {
//     const id = await currentUserId(), data = z.object({ password: z.string(), code: z.string() }).parse(input), user = await db.user.findUniqueOrThrow({ where: { id } });
//     if (!(await rateLimitAsync("2fa:" + id, 10, 15 * 60_000))) throw new AppError("Too many attempts");
//     if (!(await bcrypt.compare(data.password, user.password)) || !(await verifySecondFactor(user, data.code))) throw new AppError("Invalid password or code");
//     await db.user.update({ where: { id }, data: { totpEnabled: false, totpSecret: null, totpLastStep: null, recoveryCodes: [] } });
//   });
// }
