// "use server";
// import { AppError } from "@/lib/app-error";
// import { z } from "zod";
// import { revalidatePath } from "next/cache";
// import { db } from "@/lib/db";
// import { getRequestContext } from "@/lib/context";
// import { safe } from "@/lib/safe";
// import { audit } from "@/lib/audit";
// import { rateLimitAsync } from "@/lib/ratelimit";
// import { DocPrefs, InvoiceDefaults, parseLoose, BusinessDocDefaults } from "@/lib/docprefs";
// import { loadSaleDocument } from "@/lib/documents";
// import { renderInvoicePdf } from "@/lib/invoicepdf";
// import { pdfLabels } from "@/lib/doclabels";
// import { getFile } from "@/lib/storage";
// import { sendEmail, escapeHtml } from "@/lib/email";
// import { getLocale } from "@/i18n/server";

// const PRINT_PERMISSIONS = ["pos_product:print", "pos_service:print", "sales:print"];
// /** Any of the print permissions lets a member print / download / email sales documents of their scope. */
// export async function getDocumentContext() { const context = await getRequestContext(); if (!PRINT_PERMISSIONS.some(permission => context.perms.has(permission))) throw new AppError("FORBIDDEN: sales:print"); return context; }

// /** Chaje preferans enpresyon antrepriz la ak pa kesye a (fòma resi, fakti). */
// export async function printSettingsData() {
//   const context = await getRequestContext(), [business, mine] = await Promise.all([db.businessSetting.findUnique({ where: { businessId_key: { businessId: context.businessId, key: "doc_defaults" } } }), db.cashierPreference.findUnique({ where: { businessId_userId: { businessId: context.businessId, userId: context.userId } } })]);
//   const ownPrefs = (mine?.config ?? {}) as Record<string, unknown>;
//   return { canEditDefaults: context.perms.has("business:update"), defaults: parseLoose(BusinessDocDefaults, business?.value), mine: ownPrefs, overridden: Object.keys(ownPrefs).filter(key => key in DocPrefs.shape) };
// }
// const prefsInput = DocPrefs.partial();
// /** The user's own printing preferences (any member). Keys left out follow the business default. */
// export async function saveMyPrintPrefs(input: unknown) {
//   return safe(async () => { const context = await getRequestContext(), data = prefsInput.parse(input), config = Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined));
//     await db.cashierPreference.upsert({ where: { businessId_userId: { businessId: context.businessId, userId: context.userId } }, update: { config }, create: { businessId: context.businessId, userId: context.userId, config } }); revalidatePath("/dashboard/print-settings"); });
// }
// /** Efase preferans enpresyon pèsonèl kesye a pou li retounen sou sa antrepriz la. */
// export async function resetMyPrintPrefs() {
//   return safe(async () => { const context = await getRequestContext(); await db.cashierPreference.deleteMany({ where: { businessId: context.businessId, userId: context.userId } }); revalidatePath("/dashboard/print-settings"); });
// }
// /** Anrejistre preferans enpresyon pa defo antrepriz la. */
// export async function saveBusinessDocDefaults(input: unknown) {
//   return safe(async () => { const context = await getRequestContext("business:update"), data = DocPrefs.merge(InvoiceDefaults).parse(input);
//     await db.$transaction(async tx => { await tx.businessSetting.upsert({ where: { businessId_key: { businessId: context.businessId, key: "doc_defaults" } }, update: { value: data }, create: { businessId: context.businessId, key: "doc_defaults", value: data } }); await audit(tx, context, "DOC_DEFAULTS", "BusinessSetting", context.businessId, data); });
//     revalidatePath("/dashboard/print-settings"); });
// }
// /** Istorik imèl ki te voye pou yon fakti/kòmand. */
// export async function emailHistory(orderId: string) {
//   const context = await getDocumentContext(); await db.order.findFirstOrThrow({ where: { id: orderId, businessId: context.businessId } });
//   return (await db.emailLog.findMany({ where: { businessId: context.businessId, entity: "Order", entityId: orderId }, orderBy: { createdAt: "desc" }, take: 10 })).map(log => ({ id: log.id, to: log.to, status: log.status, error: log.error ?? "", date: log.createdAt.toISOString().slice(0, 16).replace("T", " ") }));
// }
// /** Email the invoice (PDF attached) through Resend. Every attempt is logged in EmailLog (SENT / FAILED / NOT_CONFIGURED). */
// export async function emailInvoice(input: unknown) {
//   return safe(async () => {
//     const context = await getDocumentContext(), data = z.object({ orderId: z.string(), to: z.email(), message: z.string().max(1000).optional() }).parse(input);
//     if (!(await rateLimitAsync("invmail:" + context.businessId, 60, 60 * 60_000))) throw new AppError("Too many emails – try again later");
//     const doc = await loadSaleDocument(db, { businessId: context.businessId, orderId: data.orderId, userId: context.userId, branchId: context.member.branchId }); if (!doc) throw new AppError("Order not found");
//     const labels = pdfLabels(await getLocale()), logo = doc.business.logoKey ? await getFile(doc.business.logoKey) : null, ext = doc.business.logoKey?.split(".").pop();
//     const pdf = await renderInvoicePdf(doc, labels, logo ? { bytes: logo, mime: ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg" } : null);
//     const subject = `${labels.invoice} ${doc.invoiceNumber} – ${doc.business.name}`, amount = `${doc.total.toFixed(2)} ${doc.currency}`;
//     const html = `<p>${escapeHtml(doc.customer?.name ?? "")}</p>${data.message ? `<p>${escapeHtml(data.message).replace(/\n/g, "<br>")}</p>` : ""}<p><b>${escapeHtml(labels.invoice)} ${escapeHtml(doc.invoiceNumber)}</b> · ${escapeHtml(labels.total)}: ${escapeHtml(amount)} · ${escapeHtml(labels.balance)}: ${escapeHtml(doc.balance.toFixed(2))} ${escapeHtml(doc.currency)} · ${escapeHtml(labels.dueDate)}: ${escapeHtml(doc.dueDate)}</p><p>${escapeHtml(doc.business.name)}${doc.business.phone ? " · " + escapeHtml(doc.business.phone) : ""}</p>`;
//     const mailResult = await sendEmail({ to: data.to, subject, html, attachments: [{ filename: `${doc.invoiceNumber}.pdf`, content: Buffer.from(pdf) }] }, context.businessId);
//     const status = mailResult.sent ? "SENT" : mailResult.configured ? "FAILED" : "NOT_CONFIGURED";
//     await db.emailLog.create({ data: { businessId: context.businessId, to: data.to, subject, status, entity: "Order", entityId: data.orderId, error: mailResult.error ?? null, sentBy: context.userId } });
//     await audit(db, context, "INVOICE_EMAIL", "Order", data.orderId, { to: data.to, status });
//     revalidatePath(`/dashboard/sales/invoice/${data.orderId}`);
//     if (status === "NOT_CONFIGURED") throw new AppError("Email is not configured: set it up in Settings → Email (SMTP or Resend), or download the PDF and send it yourself.");
//     if (status === "FAILED") throw new AppError("Email failed: " + (mailResult.error ?? "unknown error"));
//     return { status };
//   });
// }
