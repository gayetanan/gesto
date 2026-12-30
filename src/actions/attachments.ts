// "use server";
// import { AppError } from "@/lib/app-error";
// import { randomUUID } from "crypto";
// import { revalidatePath } from "next/cache";
// import { db } from "@/lib/db";
// import { getRequestContext } from "@/lib/context";
// import { safe } from "@/lib/safe";
// import { audit } from "@/lib/audit";
// import { putFile, deleteFile } from "@/lib/storage";
// import { MAX_UPLOAD, EXTENSION_BY_MIME, ATTACH_MODULE, sniffMime, safeName } from "@/lib/uploads";

// /** Verifye objè a (depans, PO, kòmand…) vrèman fè pati antrepriz la anvan nou manyen atachman li yo. */
// async function owns(businessId: string, entity: string, id: string) {
//   const where = { id, businessId };
//   const record = entity === "Expense" ? await db.expense.findFirst({ where: where }) : entity === "PurchaseOrder" ? await db.purchaseOrder.findFirst({ where: where }) : entity === "Order" ? await db.order.findFirst({ where: where })
//     : entity === "Asset" ? await db.asset.findFirst({ where: where }) : entity === "Debt" ? await db.debt.findFirst({ where: where }) : null;
//   if (!record) throw new AppError("Record not found");
// }
// /** Lis fichye ki atache ak yon objè (pa egzanp resi yon depans). */
// export async function listAttachments(entity: string, entityId: string) {
//   const moduleName = ATTACH_MODULE[entity]; if (!moduleName) throw new AppError("Unknown entity");
//   const context = await getRequestContext(`${moduleName}:read`); await owns(context.businessId, entity, entityId);
//   const rows = await db.attachment.findMany({ where: { businessId: context.businessId, entity, entityId }, orderBy: { createdAt: "desc" } });
//   return { canUpload: context.perms.has(`${moduleName}:create`), canDelete: context.perms.has(`${moduleName}:delete`), files: rows.map(attachment => ({ id: attachment.id, name: attachment.name, size: attachment.size ?? 0, external: !attachment.key, url: attachment.key ? `/api/attachments/${attachment.id}` : attachment.url, date: attachment.createdAt.toISOString().slice(0, 10) })) };
// }
// /** Real uploads: size limit, type detected from magic bytes (PDF/PNG/JPEG/WEBP), random storage key, tenant-scoped, served only through an authenticated route. */
// export async function uploadAttachment(formData: FormData) {
//   return safe(async () => {
//     const entity = String(formData.get("entity") ?? ""), entityId = String(formData.get("entityId") ?? ""), file = formData.get("file"), moduleName = ATTACH_MODULE[entity];
//     if (!moduleName || !(file instanceof File)) throw new AppError("Invalid upload");
//     const context = await getRequestContext(`${moduleName}:create`); await owns(context.businessId, entity, entityId);
//     if (file.size === 0 || file.size > MAX_UPLOAD) throw new AppError("File must be between 1 byte and 5 MB");
//     const bytes = new Uint8Array(await file.arrayBuffer()), mime = sniffMime(bytes);
//     if (!mime) throw new AppError("Only PDF, PNG, JPG or WEBP files are allowed");
//     const key = `${context.businessId}/${randomUUID()}.${EXTENSION_BY_MIME[mime]}`;
//     await putFile(key, bytes, mime);
//     const attachment = await db.attachment.create({ data: { businessId: context.businessId, entity, entityId, url: "", name: safeName(file.name), key, size: file.size, mime, createdBy: context.userId } });
//     await audit(db, context, "ATTACHMENT_ADD", entity, entityId, { id: attachment.id, name: attachment.name });
//     revalidatePath("/dashboard", "layout");
//   });
// }
// /** Efase yon fichye atache, si itilizatè a gen pèmisyon efase nan modil la. */
// export async function deleteAttachment(id: string) {
//   return safe(async () => {
//     const attachment = await db.attachment.findFirstOrThrow({ where: { id } }), moduleName = ATTACH_MODULE[attachment.entity], context = await getRequestContext(`${moduleName}:delete`);
//     if (attachment.businessId !== context.businessId) throw new AppError("FORBIDDEN");
//     if (attachment.key) await deleteFile(attachment.key);
//     await db.attachment.delete({ where: { id } }); await audit(db, context, "ATTACHMENT_DELETE", attachment.entity, attachment.entityId, { name: attachment.name });
//     revalidatePath("/dashboard", "layout");
//   });
// }
