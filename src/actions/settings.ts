// "use server";
// import { AppError } from "@/lib/app-error";
// import { z } from "zod";
// import { randomUUID } from "crypto";
// import { cookies } from "next/headers";
// import { revalidatePath } from "next/cache";
// import { db } from "@/lib/db";
// import { auth } from "@/lib/auth";
// import { getRequestContext } from "@/lib/context";
// import { safe } from "@/lib/safe";
// import { audit } from "@/lib/audit";
// import { putFile, deleteFile } from "@/lib/storage";
// import { sniffMime, safeName } from "@/lib/uploads";
// import { parseTaxSettings } from "@/lib/tax";
// import { EmailConfigInput, parseStored, publicConfig } from "@/lib/emailconfig";
// import { encrypt } from "@/lib/crypto";
// import { sendWithConfig, assertSafeSmtpHost } from "@/lib/email";
// import { rateLimitAsync } from "@/lib/ratelimit";

// const LOGO_MIME = new Set(["image/png", "image/jpeg", "image/webp"]), EXTENSION_BY_MIME: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
// const opt = z.string().trim().optional().transform(value => value || null);
// /** Chaje paramèt antrepriz la (enfòmasyon, deviz, si deviz prensipal ka chanje). */
// export async function settingsData() {
//   const context = await getRequestContext("business:read"), business = context.business;
//   const [currencyValue, entries] = await Promise.all([db.currency.findMany({ where: { businessId: business.id }, orderBy: { code: "asc" } }), db.journalEntry.count({ where: { businessId: business.id } })]);
//   const tax = parseTaxSettings((await db.businessSetting.findUnique({ where: { businessId_key: { businessId: business.id, key: "tax" } } }))?.value);
//   return { tax, canEdit: context.perms.has("business:update"), id: business.id, hasLogo: !!business.logo, entries, name: business.name, category: business.category ?? "", description: business.description ?? "", email: business.email ?? "", phone: business.phone ?? "", address: business.address ?? "", country: business.country ?? "", taxId: business.taxId ?? "",
//     primaryCurrency: business.primaryCurrency, reportingMode: business.reportingMode, timezone: business.timezone, currencies: currencyValue.map(currency => ({ code: currency.code, name: currency.name })) };
// }
// /** Mete ajou enfòmasyon antrepriz la (non, logo, taks, elatriye). */
// export async function updateBusiness(input: unknown) {
//   return safe(async () => {
//     const context = await getRequestContext("business:update");
//     const data = z.object({ name: z.string().trim().min(2).max(80), category: opt, description: opt, email: z.union([z.email(), z.literal("")]).optional().transform(value => value || null), phone: opt, address: opt, country: opt, taxId: opt,
//       primaryCurrency: z.string().length(3).transform(text => text.toUpperCase()), reportingMode: z.enum(["HOME", "SPLIT"]), timezone: z.string().min(3) }).parse(input);
//     try { Intl.DateTimeFormat(undefined, { timeZone: data.timezone }); } catch { throw new AppError("Invalid time zone"); }
//     if (data.primaryCurrency !== context.business.primaryCurrency) {
//       if (await db.journalEntry.count({ where: { businessId: context.businessId } })) throw new AppError("The primary currency cannot change once journal entries exist");
//       await db.currency.findFirstOrThrow({ where: { businessId: context.businessId, code: data.primaryCurrency } });
//     }
//     if (data.name !== context.business.name && await db.business.findUnique({ where: { ownerId_name: { ownerId: context.business.ownerId, name: data.name } } })) throw new AppError("Name already used");
//     await db.$transaction(async tx => { await tx.business.update({ where: { id: context.businessId }, data: data }); await audit(tx, context, "BUSINESS_UPDATE", "Business", context.businessId, data); });
//     revalidatePath("/dashboard", "layout");
//   });
// }
// /** Ajoute yon deviz (kòd ISO 3 lèt) nan antrepriz la. */
// export async function addCurrencyAction(code: string) {
//   return safe(async () => {
//     const context = await getRequestContext("business:update"), currencyCode = z.string().regex(/^[A-Za-z]{3}$/).parse(code).toUpperCase();
//     let name = currencyCode; try { name = new Intl.DisplayNames(["en"], { type: "currency" }).of(currencyCode) ?? currencyCode; } catch { /* keep code */ }
//     await db.currency.upsert({ where: { businessId_code: { businessId: context.businessId, code: currencyCode } }, update: {}, create: { businessId: context.businessId, code: currencyCode, name, symbol: currencyCode } });
//     await audit(db, context, "CURRENCY_ADD", "Currency", currencyCode); revalidatePath("/dashboard/settings");
//   });
// }
// /** Logo: PNG/JPEG/WEBP ≤ 1 MB (type from magic bytes), private storage, served through /api/business-logo/[id] to members only. */
// export async function uploadLogo(formData: FormData) {
//   return safe(async () => {
//     const context = await getRequestContext("business:update"), file = formData.get("file"); if (!(file instanceof File) || file.size === 0 || file.size > 1024 * 1024) throw new AppError("Logo must be an image up to 1 MB");
//     const bytes = new Uint8Array(await file.arrayBuffer()), mime = sniffMime(bytes); if (!mime || !LOGO_MIME.has(mime)) throw new AppError("Only PNG, JPG or WEBP images");
//     const key = `${context.businessId}/logo-${randomUUID()}.${EXTENSION_BY_MIME[mime]}`; await putFile(key, bytes, mime);
//     if (context.business.logo) await deleteFile(context.business.logo).catch(() => {});
//     await db.business.update({ where: { id: context.businessId }, data: { logo: key } }); await audit(db, context, "LOGO_UPLOAD", "Business", context.businessId, { name: safeName(file.name) });
//     revalidatePath("/dashboard", "layout");
//   });
// }
// /** Chanje antrepriz aktif la pou itilizatè ki manm plizyè antrepriz. */
// export async function switchBusiness(id: string) {
//   return safe(async () => {
//     const uid = ((await auth())?.user as any)?.id as string | undefined; if (!uid) throw new AppError("UNAUTHENTICATED");
//     await db.businessMember.findFirstOrThrow({ where: { userId: uid, businessId: id, active: true } });
//     const j = await cookies(); j.set("biz", id, { path: "/", httpOnly: true, sameSite: "lax", maxAge: 31536000 }); j.delete("branch"); revalidatePath("/dashboard", "layout");
//   });
// }
// /** Chanje filyal aktif la (si kont lan pa bloke sou yon filyal). */
// export async function switchBranch(id: string) {
//   return safe(async () => {
//     const context = await getRequestContext(); if (context.member.branchId) throw new AppError("Your account is bound to one branch");
//     await db.branch.findFirstOrThrow({ where: { id, businessId: context.businessId } }); (await cookies()).set("branch", id, { path: "/", httpOnly: true, sameSite: "lax", maxAge: 31536000 }); revalidatePath("/dashboard", "layout");
//   });
// }

// /** Sales tax applied by the POS and service invoices to taxable products/services (Cr 2300 Sales Tax Payable). */
// export async function saveTaxSettings(input: unknown) {
//   return safe(async () => {
//     const context = await getRequestContext("business:update"), data = z.object({ enabled: z.boolean(), rate: z.coerce.number().min(0).max(100), name: z.string().trim().min(1).max(20) }).parse(input);
//     await db.$transaction(async tx => { await tx.businessSetting.upsert({ where: { businessId_key: { businessId: context.businessId, key: "tax" } }, update: { value: data }, create: { businessId: context.businessId, key: "tax", value: data } }); await audit(tx, context, "TAX_SETTINGS", "BusinessSetting", context.businessId, data); });
//     revalidatePath("/dashboard", "layout");
//   });
// }

// // ───── Email settings (SMTP / Resend per business) ─────
// export async function emailSettingsData() {
//   const context = await getRequestContext("business:update"), row = await db.businessSetting.findUnique({ where: { businessId_key: { businessId: context.businessId, key: "email_config" } } });
//   return { config: publicConfig(parseStored(row?.value)), envAvailable: !!(process.env.RESEND_API_KEY || process.env.SMTP_URL), me: (await db.user.findUnique({ where: { id: context.userId }, select: { email: true } }))?.email ?? "" };
// }
// /** Saves the business email provider. The password / API key is encrypted at rest and never sent back to the browser; leave it empty to keep the stored one. */
// export async function saveEmailSettings(input: unknown) {
//   return safe(async () => {
//     const context = await getRequestContext("business:update"), data = EmailConfigInput.parse(input);
//     const old = parseStored((await db.businessSetting.findUnique({ where: { businessId_key: { businessId: context.businessId, key: "email_config" } } }))?.value);
//     if (data.provider !== "env" && !data.fromEmail) throw new AppError("Sender address is required");
//     if (data.provider === "smtp") await assertSafeSmtpHost(data.smtpHost);
//     const secretEnc = data.secret ? encrypt(data.secret) : data.provider === old.provider ? old.secretEnc : undefined;
//     if (data.provider === "resend" && !secretEnc) throw new AppError("Resend API key is required");
//     const value = { provider: data.provider, fromName: data.fromName, fromEmail: data.fromEmail, smtpHost: data.smtpHost, smtpPort: data.smtpPort, smtpUser: data.smtpUser, ...(secretEnc ? { secretEnc } : {}) };
//     await db.$transaction(async tx => { await tx.businessSetting.upsert({ where: { businessId_key: { businessId: context.businessId, key: "email_config" } }, update: { value }, create: { businessId: context.businessId, key: "email_config", value } });
//       await audit(tx, context, "EMAIL_SETTINGS", "BusinessSetting", context.businessId, { provider: data.provider, fromEmail: data.fromEmail, smtpHost: data.smtpHost, smtpPort: data.smtpPort, secretChanged: !!data.secret }); });
//     revalidatePath("/dashboard/settings");
//   });
// }
// /** Voye yon imèl tès ak konfigirasyon imèl antrepriz la (limit 10 pa èdtan). */
// export async function sendTestEmail(to: string) {
//   return safe(async () => {
//     const context = await getRequestContext("business:update"), addr = z.email().parse(to);
//     if (!(await rateLimitAsync("mailtest:" + context.businessId, 10, 60 * 60_000))) throw new AppError("Too many test emails");
//     const config = parseStored((await db.businessSetting.findUnique({ where: { businessId_key: { businessId: context.businessId, key: "email_config" } } }))?.value);
//     const mailResult = await sendWithConfig(config, { to: addr, subject: `ABC – test email (${context.business.name})`, html: `<p>✓ Email settings for <b>${context.business.name.replace(/[<>&]/g, "")}</b> work.</p>` });
//     await db.emailLog.create({ data: { businessId: context.businessId, to: addr, subject: "Test email", status: mailResult.sent ? "SENT" : mailResult.configured ? "FAILED" : "NOT_CONFIGURED", entity: "Test", entityId: context.userId, error: mailResult.error ?? null, sentBy: context.userId } });
//     if (!mailResult.sent) throw new AppError(mailResult.configured ? "Sending failed: " + (mailResult.error ?? "unknown") : "Email is not configured" + (mailResult.error ? ": " + mailResult.error : ""));
//     return { via: mailResult.via ?? "" };
//   });
// }
