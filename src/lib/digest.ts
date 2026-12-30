// import type { Tx } from "./ledger";
// import { sendEmail, escapeHtml } from "./email";
// export const DIGEST_TYPES = ["LOW_STOCK", "PENDING_APPROVAL", "OVERDUE_DEBT", "CUSTOMER_PAYMENT", "SERVICE_COMPLETED", "NEW_PURCHASE", "MONTH_END", "APPROVAL_APPROVED", "APPROVAL_REJECTED"] as const;
// export type DigestSettings = { enabled: boolean; types: string[]; recipients: string[] };
// /** Li konfigirasyon rezime imèl la ak valè pa defo si done yo pa bon. */
// export function parseDigest(raw: unknown): DigestSettings {
//   const values = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {}, stringArray = (value: unknown) => (Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : []);
//   return { enabled: values.enabled === true, types: stringArray(values.types).filter(type => (DIGEST_TYPES as readonly string[]).includes(type)), recipients: stringArray(values.recipients) };
// }
// /** Pure: group notifications into one email body (counts per type + the latest messages). */
// export function buildDigest(items: { type: string; message: string; createdAt: Date }[], business: string, maxPerType = 15) {
//   const by = new Map<string, typeof items>(); for (const i of items) by.set(i.type, [...(by.get(i.type) ?? []), i]);
//   const html = [...by].map(([type, list]) => `<h3 style="margin:16px 0 4px">${escapeHtml(type)} (${list.length})</h3><ul>${list.slice(0, maxPerType).map(i => `<li>${escapeHtml(i.createdAt.toISOString().slice(0, 16).replace("T", " "))} – ${escapeHtml(i.message)}</li>`).join("")}${list.length > maxPerType ? `<li>… +${list.length - maxPerType}</li>` : ""}</ul>`).join("");
//   return { subject: `${business} – ${items.length} notification(s)`, html: `<p><b>${escapeHtml(business)}</b></p>${html}` };
// }
// /** Email digest of the notifications created since the last run, to the chosen members (business-wide notices + each member's own). Logged in EmailLog. */
// export async function sendDigest(db: Tx, businessId: string, now = new Date()) {
//   const [business, cfgRow, lastRow] = await Promise.all([db.business.findUniqueOrThrow({ where: { id: businessId } }), db.businessSetting.findUnique({ where: { businessId_key: { businessId, key: "email_notifications" } } }), db.businessSetting.findUnique({ where: { businessId_key: { businessId, key: "email_digest_last" } } })]);
//   const config = parseDigest(cfgRow?.value); if (!config.enabled || !config.recipients.length || !config.types.length) return { sent: 0, skipped: "disabled" };
//   const since = lastRow?.value ? new Date(String(lastRow.value)) : new Date(now.getTime() - 86_400_000);
//   const members = await db.businessMember.findMany({ where: { businessId, active: true, userId: { in: config.recipients } }, include: { user: { select: { id: true, email: true } } } });
//   let sent = 0;
//   for (const member of members) {
//     const items = await db.notification.findMany({ where: { businessId, type: { in: config.types }, createdAt: { gt: since, lte: now }, OR: [{ userId: null }, { userId: member.userId }] }, orderBy: { createdAt: "desc" }, take: 500 });
//     if (!items.length) continue;
//     const { subject, html } = buildDigest(items, business.name), mailResult = await sendEmail({ to: member.user.email, subject, html }, businessId);
//     await db.emailLog.create({ data: { businessId, to: member.user.email, subject, status: mailResult.sent ? "SENT" : mailResult.configured ? "FAILED" : "NOT_CONFIGURED", entity: "Digest", entityId: member.userId, error: mailResult.error ?? null } });
//     if (mailResult.sent) sent++;
//   }
//   await db.businessSetting.upsert({ where: { businessId_key: { businessId, key: "email_digest_last" } }, update: { value: now.toISOString() }, create: { businessId, key: "email_digest_last", value: now.toISOString() } });
//   return { sent, recipients: members.length };
// }
