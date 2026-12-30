// "use server";
// import { AppError } from "@/lib/app-error";
// import { randomUUID } from "crypto";
// import { revalidatePath } from "next/cache";
// import { db } from "@/lib/db";
// import { getRequestContext } from "@/lib/context";
// import { safe } from "@/lib/safe";
// import { audit } from "@/lib/audit";
// import { putFile, deleteFile } from "@/lib/storage";
// import { sniffMime } from "@/lib/uploads";
// const EXTENSION_BY_MIME: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
// /** Delete the stored file only when no other product (e.g. a variant that inherited it) still uses it. */
// async function release(key: string | null, exceptId: string) { if (key && !(await db.product.count({ where: { image: key, id: { not: exceptId } } }))) await deleteFile(key).catch(() => {}); }
// /** Product photo: PNG/JPG/WEBP ≤ 2 MB (type from magic bytes), private storage, served to members by /api/product-image/[id]. */
// export async function uploadProductImage(formData: FormData) {
//   return safe(async () => {
//     const context = await getRequestContext("inventory:update"), id = String(formData.get("productId") ?? ""), file = formData.get("file");
//     const product = await db.product.findFirstOrThrow({ where: { id, businessId: context.businessId } });
//     if (!(file instanceof File) || file.size === 0 || file.size > 2 * 1024 * 1024) throw new AppError("Image must be up to 2 MB");
//     const bytes = new Uint8Array(await file.arrayBuffer()), mime = sniffMime(bytes); if (!mime || !EXTENSION_BY_MIME[mime]) throw new AppError("Only PNG, JPG or WEBP images");
//     const key = `${context.businessId}/products/${randomUUID()}.${EXTENSION_BY_MIME[mime]}`; await putFile(key, bytes, mime);
//     await db.product.update({ where: { id: product.id }, data: { image: key } }); await release(product.image, product.id);
//     await audit(db, context, "PRODUCT_IMAGE", "Product", product.id); revalidatePath("/dashboard/inventory"); revalidatePath("/dashboard/pos");
//   });
// }
// /** Retire foto yon pwodui. */
// export async function removeProductImage(productId: string) {
//   return safe(async () => { const context = await getRequestContext("inventory:update"), product = await db.product.findFirstOrThrow({ where: { id: productId, businessId: context.businessId } });
//     await db.product.update({ where: { id: product.id }, data: { image: null } }); await release(product.image, product.id); revalidatePath("/dashboard/inventory"); revalidatePath("/dashboard/pos"); });
// }
