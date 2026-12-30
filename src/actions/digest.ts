// "use server";
// import { AppError } from "@/lib/app-error";
// import { z } from "zod";
// import { revalidatePath } from "next/cache";
// import { db } from "@/lib/db";
// import { getRequestContext } from "@/lib/context";
// import { safe } from "@/lib/safe";
// import { audit } from "@/lib/audit";
// import { DIGEST_TYPES, parseDigest, sendDigest } from "@/lib/digest";
// import { emailConfigured } from "@/lib/email";
// /** Chaje konfigirasyon rezime imèl chak jou (tip, destinatè, istorik voye). */
// export async function digestData() {
//   const context = await getRequestContext("business:update");
//   const [config, members, logs] = await Promise.all([db.businessSetting.findUnique({ where: { businessId_key: { businessId: context.businessId, key: "email_notifications" } } }), db.businessMember.findMany({ where: { businessId: context.businessId, active: true }, include: { user: { select: { id: true, name: true, email: true } }, role: true } }),
//     db.emailLog.findMany({ where: { businessId: context.businessId, entity: "Digest" }, orderBy: { createdAt: "desc" }, take: 10 })]);
//   return { cfg: parseDigest(config?.value), types: [...DIGEST_TYPES], configured: await emailConfigured(context.businessId), members: members.map(member => ({ id: member.userId, name: member.user.name, email: member.user.email, role: member.role.name })),
//     logs: logs.map(log => ({ id: log.id, to: log.to, status: log.status, date: log.createdAt.toISOString().slice(0, 16).replace("T", " ") })) };
// }
// /** Anrejistre konfigirasyon rezime imèl la. */
// export async function saveDigest(input: unknown) {
//   return safe(async () => { const context = await getRequestContext("business:update"), data = z.object({ enabled: z.boolean(), types: z.array(z.enum(DIGEST_TYPES)), recipients: z.array(z.string()).max(50) }).parse(input);
//     const ok = (await db.businessMember.findMany({ where: { businessId: context.businessId, userId: { in: data.recipients } }, select: { userId: true } })).map(member => member.userId); const settings = { ...data, recipients: ok };
//     await db.$transaction(async tx => { await tx.businessSetting.upsert({ where: { businessId_key: { businessId: context.businessId, key: "email_notifications" } }, update: { value: settings }, create: { businessId: context.businessId, key: "email_notifications", value: settings } }); await audit(tx, context, "EMAIL_DIGEST_SETTINGS", "BusinessSetting", context.businessId, settings); });
//     revalidatePath("/dashboard/notifications"); });
// }
// /** Voye rezime imèl la touswit (pou teste). */
// export async function sendDigestNow() {
//   return safe(async () => { const context = await getRequestContext("business:update"); if (!(await emailConfigured(context.businessId))) throw new AppError("Email is not configured: Settings → Email"); const digestResult = await sendDigest(db, context.businessId); revalidatePath("/dashboard/notifications"); return digestResult; });
// }
