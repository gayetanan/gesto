// "use server";
// import { AppError } from "@/lib/app-error";
// import bcrypt from "bcryptjs";
// import { z } from "zod";
// import { cookies, headers } from "next/headers";
// import { rateLimitAsync } from "@/lib/ratelimit";
// import { db } from "@/lib/db";
// import { auth, signIn } from "@/lib/auth";
// import { redirect } from "next/navigation";
// import { safe } from "@/lib/safe";
// import { bootstrapBusiness } from "@/lib/setup";
// import { CredentialsSignin } from "next-auth";
// import errorHandler from "@/lib/error-handler";

// import { registerPayloadSchema, RegisterUserShape } from "@/lib/validations/validation.server";
// import { ErrorType } from "../../types/errors";

// interface RegisterSuccessResult {
//   ok: true
// }
// export type RegisterResult = RegisterSuccessResult | ErrorType

// interface Props {
//   prevState: RegisterResult
//   payload: RegisterUserShape
// }
// /** Enskri yon nouvo itilizatè (ak limit tantativ pa IP pou anpeche abi), epi konekte l sou sèvè a. Si tout bagay mache, li redirije sou /onboarding. */
// export async function registerUser({ payload }: Props): Promise<RegisterResult> {
//   let created = false;
//   try {
//     const data = registerPayloadSchema.parse(payload), email = data.email.toLowerCase();
//     const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
//     if (!(await rateLimitAsync("register:" + ip, 10, 60 * 60_000))) return { ok: false, errors: [{ message: "errTooManyAttempts" }] };

//     if (await db.user.findUnique({ where: { email } })) return { ok: false, errors: [{ field: "email", message: "errEmailUsed" }] };

//     await db.user.create({ data: { ...data, phone: data.phone || undefined, email, password: await bcrypt.hash(data.password, 12) } });
//     created = true;

//     // Voye yon NEXT_REDIRECT ke errorHandler re-voye (unstable_rethrow).
//     await signIn("credentials", { email, password: data.password, redirectTo: "/onboarding" });
//     return { ok: true };
//   } catch (error) {
//     // Kont lan kreye men koneksyon an echwe (egz. rate limit login): voye l sou paj login lan.
//     if (created && error instanceof CredentialsSignin) redirect("/login");
//     return errorHandler(error);
//   }
// }

// const opt = z.string().trim().optional().transform(value => value || undefined);
// const businessSchema = z.object({
//   name: z.string().trim().min(2).max(80), category: opt, description: opt, email: z.union([z.email(), z.literal("")]).optional().transform(value => value || undefined), phone: opt, address: opt, country: opt, taxId: opt,
//   primaryCurrency: z.string().length(3).transform(text => text.toUpperCase()), supportedCurrencies: z.array(z.string().length(3)).default([]), timezone: z.string().min(3).default("America/Port-au-Prince")
// });



// /** New business for the signed-in user (also used to add more businesses): creates roles, permissions, default branch/warehouse, chart of accounts, cash accounts and the current financial period, then makes it the active one. */
// export async function createBusiness(input: unknown) {
//   return safe(async () => {
//     const uid = ((await auth())?.user as any)?.id as string | undefined; if (!uid) throw new AppError("UNAUTHENTICATED");

//     const data = businessSchema.parse(input); try { Intl.DateTimeFormat(undefined, { timeZone: data.timezone }); } catch { throw new AppError("Invalid time zone"); }

//     if (await db.business.findUnique({ where: { ownerId_name: { ownerId: uid, name: data.name } } })) throw new AppError("You already own a business with this name");

//     const extra = [...new Set(data.supportedCurrencies.map(supportedCurrency => supportedCurrency.toUpperCase()))].filter(currencyCode => currencyCode !== data.primaryCurrency);

//     const businessValue = await db.$transaction(async tx => {
//       const business = await tx.business.create({ data: { name: data.name, category: data.category, description: data.description, email: data.email, phone: data.phone, address: data.address, country: data.country, taxId: data.taxId, primaryCurrency: data.primaryCurrency, timezone: data.timezone, ownerId: uid } });
//       await bootstrapBusiness(tx, business.id, uid, data.primaryCurrency, extra); return business;
//     }, { timeout: 600_000 });

//     (await cookies()).set("biz", businessValue.id, { path: "/", httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });

//     return { businessId: businessValue.id };
//   });
// }
