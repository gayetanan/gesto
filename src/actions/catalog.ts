// "use server";
// import { AppError } from "@/lib/app-error";
// import { z } from "zod";
// import { revalidatePath } from "next/cache";
// import { db } from "@/lib/db";
// import { getRequestContext } from "@/lib/context";
// import { safe } from "@/lib/safe";
// import { audit } from "@/lib/audit";
// import { buildCombos, sameAttrs, uniqueSku } from "@/lib/variants";

// const refreshPages = () => { revalidatePath("/dashboard/inventory"); revalidatePath("/dashboard/pos"); };
// /** Edit a product (name, barcode, category, prices, min stock, active). */
// export async function updateProduct(input: unknown) {
//   return safe(async () => {
//     const context = await getRequestContext("inventory:update");
//     const data = z.object({ id: z.string(), name: z.string().trim().min(1).max(120), barcode: z.string().trim().max(60).optional(), category: z.string().trim().max(60).optional(), description: z.string().trim().max(500).optional(),
//       sellingPrice: z.coerce.number().positive(), purchasePrice: z.coerce.number().min(0), minStock: z.coerce.number().min(0), unit: z.string().trim().min(1).max(20).default("unit"), active: z.boolean(), taxable: z.boolean().default(true) }).parse(input);
//     const product = await db.product.findFirstOrThrow({ where: { id: data.id, businessId: context.businessId } });
//     if (data.barcode && await db.product.findFirst({ where: { businessId: context.businessId, barcode: data.barcode, id: { not: product.id } } })) throw new AppError("Another product already uses this barcode");
//     const categoryId = data.category ? (await db.productCategory.upsert({ where: { businessId_name: { businessId: context.businessId, name: data.category } }, update: {}, create: { businessId: context.businessId, name: data.category } })).id : null;
//     await db.$transaction(async tx => {
//       await tx.product.update({ where: { id: product.id }, data: { name: data.name, barcode: data.barcode || null, categoryId, description: data.description || null, sellingPrice: data.sellingPrice, purchasePrice: data.purchasePrice, minStock: data.minStock, unit: data.unit, active: data.active, taxable: data.taxable } });
//       if (!data.active) await tx.product.updateMany({ where: { parentId: product.id }, data: { active: false } }); // deactivating a group deactivates its variants
//       await audit(tx, context, "PRODUCT_UPDATE", "Product", product.id, data);
//     });
//     refreshPages();
//   });
// }
// /** Generate the missing variants of a product from an option matrix. Each variant is a full product (own SKU, barcode, price, stock, average cost) linked to its parent, so POS, purchasing, services and COGS work unchanged. The parent becomes a group: it cannot hold stock, be sold or be bought. */
// export async function generateVariants(input: unknown) {
//   return safe(async () => {
//     const context = await getRequestContext("inventory:create");
//     const data = z.object({ productId: z.string(), options: z.array(z.object({ name: z.string().max(30), values: z.array(z.string().max(30)).max(30) })).min(1).max(3) }).parse(input);
//     const product = await db.product.findFirstOrThrow({ where: { id: data.productId, businessId: context.businessId }, include: { children: true } });
//     if (product.parentId) throw new AppError("A variant cannot have its own variants");
//     const held = await db.stock.aggregate({ where: { productId: product.id }, _sum: { quantity: true, reserved: true } });
//     if (Number(held._sum.quantity ?? 0) !== 0 || Number(held._sum.reserved ?? 0) !== 0) throw new AppError("Move or adjust this product's stock to zero before adding variants (stock is kept per variant)");
//     if (await db.orderItem.count({ where: { productId: product.id, order: { status: { notIn: ["DELIVERED", "CANCELLED"] } } } }) || await db.purchaseOrderItem.count({ where: { productId: product.id, order: { status: { notIn: ["RECEIVED", "CANCELLED"] } } } }))
//       throw new AppError("Finish or cancel the open orders that use this product first");
//     const combos = buildCombos(data.options), todo = combos.filter(combination => !product.children.some(child => sameAttrs(child.attributes as Record<string, string> | null, combination.attrs)));
//     if (!todo.length) throw new AppError("All these variants already exist");
//     const taken = new Set((await db.product.findMany({ where: { businessId: context.businessId }, select: { sku: true } })).map(variant => variant.sku));
//     const created = await db.$transaction(async tx => {
//       const out: string[] = [];
//       for (const combination of todo) {
//         const sku = uniqueSku(`${product.sku}-${combination.skuSuffix}`, taken); taken.add(sku);
//         await tx.product.create({ data: { businessId: context.businessId, parentId: product.id, attributes: combination.attrs, name: `${product.name} – ${combination.label}`, sku, categoryId: product.categoryId, description: product.description, sellingPrice: product.sellingPrice, purchasePrice: product.purchasePrice, unit: product.unit, minStock: product.minStock, image: product.image, taxable: product.taxable } });
//         out.push(sku);
//       }
//       await audit(tx, context, "VARIANTS_CREATE", "Product", product.id, { skus: out }); return out;
//     }, { timeout: 30000 });
//     refreshPages(); return { created: created.length };
//   });
// }
