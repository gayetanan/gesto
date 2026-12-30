// "use server";
// import { AppError } from "@/lib/app-error";
// import { z } from "zod";
// import { revalidatePath } from "next/cache";
// import { db } from "@/lib/db";
// import { getRequestContext } from "@/lib/context";
// import { safe } from "@/lib/safe";
// import { audit } from "@/lib/audit";
// import { formatNumber } from "@/lib/ledger";
// import { createPO } from "@/lib/purchasing";

// type Item = { productId: string; qty: number };
// const refreshPages = () => revalidatePath("/dashboard/requisitions");
// /** Chaje demann acha (rekizisyon) yo ak done fòm lan. */
// export async function requisitionsData() {
//   const context = await getRequestContext("purchasing:read"), branch = context.member.branchId ? { branchId: context.member.branchId } : {};
//   const [reqs, products, warehouses, suppliers, currencyValue] = await Promise.all([db.purchaseRequisition.findMany({ where: { businessId: context.businessId, ...branch }, orderBy: { createdAt: "desc" }, take: 200 }), db.product.findMany({ where: { businessId: context.businessId, active: true, children: { none: {} } }, orderBy: { name: "asc" } }),
//     db.warehouse.findMany({ where: { businessId: context.businessId, active: true, ...branch }, include: { branch: true } }), db.supplier.findMany({ where: { businessId: context.businessId }, orderBy: { name: "asc" } }), db.currency.findMany({ where: { businessId: context.businessId } })]);
//   const productNameById = new Map(products.map(product => [product.id, product.name])), warehouseNameById = new Map(warehouses.map(warehouse => [warehouse.id, `${warehouse.branch.name} – ${warehouse.name}`]));
//   return { primary: context.business.primaryCurrency, flags: { create: context.perms.has("purchasing:create"), approve: context.perms.has("purchasing:approve") }, currencies: currencyValue.map(currency => currency.code),
//     products: products.map(product => ({ id: product.id, name: product.name, sku: product.sku })), warehouses: warehouses.map(warehouse => ({ id: warehouse.id, name: `${warehouse.branch.name} – ${warehouse.name}` })), suppliers: suppliers.map(supplier => ({ id: supplier.id, name: supplier.name })),
//     rows: reqs.map(request => ({ id: request.id, number: request.number, date: request.createdAt.toISOString().slice(0, 10), warehouse: warehouseNameById.get(request.warehouseId) ?? "", description: request.description ?? "", status: request.status, orderId: request.orderId ?? "",
//       items: (request.items as Item[]).map(i => ({ name: productNameById.get(i.productId) ?? i.productId, qty: i.qty })) })) };
// }
// /** Kreye yon demann acha (rekizisyon) pou yon depo. */
// export async function createRequisition(input: unknown) {
//   return safe(async () => { const context = await getRequestContext("purchasing:create");
//     const data = z.object({ warehouseId: z.string(), description: z.string().optional(), items: z.array(z.object({ productId: z.string(), qty: z.coerce.number().positive() })).min(1) }).parse(input);
//     const warehouse = await db.warehouse.findFirstOrThrow({ where: { id: data.warehouseId, businessId: context.businessId, ...(context.member.branchId ? { branchId: context.member.branchId } : {}) } });
//     const ids = [...new Set(data.items.map(i => i.productId))]; if ((await db.product.count({ where: { id: { in: ids }, businessId: context.businessId, children: { none: {} } } })) !== ids.length) throw new AppError("Invalid product");
//     await db.$transaction(async tx => { const count = await tx.purchaseRequisition.count({ where: { businessId: context.businessId } });
//       const purchaseRequisition = await tx.purchaseRequisition.create({ data: { businessId: context.businessId, number: formatNumber("REQ", count + 1), branchId: warehouse.branchId, warehouseId: warehouse.id, items: data.items, description: data.description || null, createdBy: context.userId } }); await audit(tx, context, "REQ_CREATE", "PurchaseRequisition", purchaseRequisition.id, data); }); refreshPages(); });
// }
// /** Apwouve oswa rejte yon demann acha. */
// export async function decideRequisition(id: string, approve: boolean) {
//   return safe(async () => { const context = await getRequestContext("purchasing:approve"), purchaseRequisition = await db.purchaseRequisition.findFirstOrThrow({ where: { id, businessId: context.businessId } }); if (purchaseRequisition.status !== "OPEN") throw new AppError("Requisition is not open");
//     await db.$transaction(async tx => { await tx.purchaseRequisition.update({ where: { id }, data: { status: approve ? "APPROVED" : "REJECTED" } }); await audit(tx, context, approve ? "REQ_APPROVED" : "REQ_REJECTED", "PurchaseRequisition", id); }); refreshPages(); });
// }
// /** Approved requisition → draft PO (unit costs come from each product's purchase price; edit them on the PO flow before ordering). */
// export async function convertRequisition(input: unknown) {
//   return safe(async () => { const context = await getRequestContext("purchasing:create");
//     const data = z.object({ id: z.string(), supplierId: z.string(), currency: z.string().length(3), paymentType: z.enum(["CASH", "CREDIT"]), dueDate: z.string().optional() }).parse(input);
//     const purchaseRequisition = await db.purchaseRequisition.findFirstOrThrow({ where: { id: data.id, businessId: context.businessId } }); if (purchaseRequisition.status !== "APPROVED") throw new AppError("Only approved requisitions can be converted");
//     const items = purchaseRequisition.items as Item[], prods = new Map((await db.product.findMany({ where: { id: { in: items.map(i => i.productId) } } })).map(product => [product.id, product]));
//     const purchaseOrderValue = await db.$transaction(async tx => { const purchaseOrder = await createPO(tx, { businessId: context.businessId, warehouseId: purchaseRequisition.warehouseId, supplierId: data.supplierId, currency: data.currency, paymentType: data.paymentType, dueDate: data.dueDate ? new Date(data.dueDate) : undefined, notes: `From ${purchaseRequisition.number}`, userId: context.userId,
//         items: items.map(i => ({ productId: i.productId, quantity: i.qty, unitCost: Number(prods.get(i.productId)?.purchasePrice ?? 0) })) });
//       await tx.purchaseRequisition.update({ where: { id: purchaseRequisition.id }, data: { status: "CONVERTED", orderId: purchaseOrder.id } }); await audit(tx, context, "REQ_CONVERTED", "PurchaseRequisition", purchaseRequisition.id, { po: purchaseOrder.number }); return purchaseOrder; }, { timeout: 30000 });
//     refreshPages(); revalidatePath("/dashboard/purchasing"); return { id: purchaseOrderValue.id }; });
// }
