// export const MAX_UPLOAD = 5 * 1024 * 1024;
// export const EXTENSION_BY_MIME: Record<string, string> = { "application/pdf": "pdf", "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
// /** Detects the real type from magic bytes (the browser-supplied MIME type is never trusted). */
// export function sniffMime(bytes: Uint8Array): string | null {
//   const bytesMatchAt = (i: number, ...signature: number[]) => signature.every((byte, index) => bytes[i + index] === byte);
//   if (bytesMatchAt(0, 0x25, 0x50, 0x44, 0x46)) return "application/pdf";
//   if (bytesMatchAt(0, 0x89, 0x50, 0x4e, 0x47)) return "image/png";
//   if (bytesMatchAt(0, 0xff, 0xd8, 0xff)) return "image/jpeg";
//   if (bytesMatchAt(0, 0x52, 0x49, 0x46, 0x46) && bytesMatchAt(8, 0x57, 0x45, 0x42, 0x50)) return "image/webp";
//   return null;
// }
// /** Netwaye non yon fichye (retire karaktè danjere). */
// export const safeName = (name: string) => name.replace(/[^\w.\- ]+/g, "_").slice(0, 120) || "file";
// /** Which module's permissions guard each attachable record type. */
// export const ATTACH_MODULE: Record<string, string> = { Expense: "expenses", PurchaseOrder: "purchasing", Order: "sales", Asset: "assets", Debt: "debts" };
