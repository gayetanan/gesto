// import { AppError } from "@/lib/app-error";
// import { z } from "zod";
// import type { Tx } from "./ledger";
// const opt = z.string().optional().transform(value => (value ? value : undefined));
// const SCHEMAS = {
//   products: z.object({ name: z.string().min(1), sku: z.string().min(1), barcode: opt, category: opt, sellingPrice: z.coerce.number().positive(), purchasePrice: z.coerce.number().min(0).default(0), minStock: z.coerce.number().min(0).default(0) }),
//   customers: z.object({ name: z.string().min(1), email: opt, phone: opt, address: opt, type: z.string().optional().transform(value => value || "RETAIL") }),
//   suppliers: z.object({ name: z.string().min(1), email: opt, phone: opt, address: opt, taxId: opt, contact: opt }),
// };
// export const MAX_IMPORT_ROWS = 5000;
// /** All-or-nothing: if any row is invalid nothing is written. Products upsert by SKU; customers by email (else create); suppliers by name. */
// export async function importRows(tx: Tx, input: { businessId: string; entity: "products" | "customers" | "suppliers"; records: Record<string, string>[] }) {
//   if (input.records.length > MAX_IMPORT_ROWS) throw new AppError(`Max ${MAX_IMPORT_ROWS} rows`);
//   const errors: { row: number; message: string }[] = [], ok: any[] = [];
//   input.records.forEach((record, i) => { const parsed = SCHEMAS[input.entity].safeParse(record); if (parsed.success) ok.push(parsed.data); else errors.push({ row: i + 2, message: parsed.error.issues.map(issue => `${issue.path.join(".")}: ${issue.message}`).join("; ") }); });
//   if (errors.length) return { created: 0, updated: 0, errors: errors.slice(0, 50) };
//   let created = 0, updated = 0; const businessId = input.businessId;
//   for (const dataValue of ok) {
//     if (input.entity === "products") {
//       const categoryId = dataValue.category ? (await tx.productCategory.upsert({ where: { businessId_name: { businessId, name: dataValue.category } }, update: {}, create: { businessId, name: dataValue.category } })).id : undefined;
//       const data = { name: dataValue.name, barcode: dataValue.barcode, categoryId, sellingPrice: dataValue.sellingPrice, purchasePrice: dataValue.purchasePrice, minStock: dataValue.minStock };
//       const product = await tx.product.findUnique({ where: { businessId_sku: { businessId, sku: dataValue.sku } } });
//       if (product) { await tx.product.update({ where: { id: product.id }, data }); updated++; } else { await tx.product.create({ data: { ...data, businessId, sku: dataValue.sku } }); created++; }
//     } else if (input.entity === "customers") {
//       const existing = dataValue.email ? await tx.customer.findFirst({ where: { businessId, email: dataValue.email } }) : null;
//       if (existing) { await tx.customer.update({ where: { id: existing.id }, data: dataValue }); updated++; } else { await tx.customer.create({ data: { ...dataValue, businessId } }); created++; }
//     } else {
//       const supplier = await tx.supplier.findFirst({ where: { businessId, name: dataValue.name } });
//       if (supplier) { await tx.supplier.update({ where: { id: supplier.id }, data: dataValue }); updated++; } else { await tx.supplier.create({ data: { ...dataValue, businessId } }); created++; }
//     }
//   }
//   return { created, updated, errors };
// }
