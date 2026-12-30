// "use server";
// import { AppError } from "@/lib/app-error";
// import { z } from "zod";
// import { db } from "@/lib/db";
// import { getRequestContext } from "@/lib/context";
// import { safe } from "@/lib/safe";
// import { signedQty } from "@/lib/variants";

// /** Done filtè paj istorik stock la (pwodui, depo). */
// export async function historyMeta() {
//   const context = await getRequestContext("inventory:read"), branch = context.member.branchId ? { branchId: context.member.branchId } : {};
//   const [products, warehouses] = await Promise.all([db.product.findMany({ where: { businessId: context.businessId, children: { none: {} } }, orderBy: { name: "asc" }, select: { id: true, name: true, sku: true } }),
//     db.warehouse.findMany({ where: { businessId: context.businessId, ...branch }, include: { branch: true }, orderBy: { name: "asc" } })]);
//   return { currency: context.business.primaryCurrency, canExport: context.perms.has("inventory:export"), products: products.map(product => ({ id: product.id, name: `${product.name} (${product.sku})` })), warehouses: warehouses.map(warehouse => ({ id: warehouse.id, name: `${warehouse.branch.name} – ${warehouse.name}` })) };
// }
// /** Stock movement history: every IN / OUT / ADJUST with its origin (sale, service, purchase, return, transfer, manual), user and value. Cursor-paginated, branch-scoped. */
// export async function stockHistory(input: unknown) {
//   return safe(async () => {
//     const context = await getRequestContext("inventory:read");
//     const data = z.object({ productId: z.string().optional(), warehouseId: z.string().optional(), type: z.string().max(20).optional(), origin: z.string().max(30).optional(), from: z.string().optional(), to: z.string().optional(), cursor: z.string().optional() }).parse(input);
//     const allowed = context.member.branchId ? (await db.warehouse.findMany({ where: { businessId: context.businessId, branchId: context.member.branchId }, select: { id: true } })).map(warehouse => warehouse.id) : null;
//     if (data.warehouseId && allowed && !allowed.includes(data.warehouseId)) throw new AppError("FORBIDDEN_BRANCH");
//     const range = { ...(data.from ? { gte: new Date(data.from + "T00:00:00Z") } : {}), ...(data.to ? { lte: new Date(data.to + "T23:59:59.999Z") } : {}) };
//     const rows = await db.stockMovement.findMany({ where: { businessId: context.businessId, ...(data.productId ? { productId: data.productId } : {}), ...(data.warehouseId ? { warehouseId: data.warehouseId } : allowed ? { warehouseId: { in: allowed } } : {}),
//       ...(data.type ? { type: data.type } : {}), ...(data.origin ? { origin: data.origin } : {}), ...(Object.keys(range).length ? { createdAt: range } : {}) }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 101, ...(data.cursor ? { cursor: { id: data.cursor }, skip: 1 } : {}) });
//     const page = rows.slice(0, 100), ids = (field: "productId" | "warehouseId" | "createdBy") => [...new Set(page.map(movement => movement[field]))];
//     const [prods, warehouses, users] = await Promise.all([db.product.findMany({ where: { id: { in: ids("productId") } }, select: { id: true, name: true, sku: true } }), db.warehouse.findMany({ where: { id: { in: ids("warehouseId") } }, include: { branch: true } }), db.user.findMany({ where: { id: { in: ids("createdBy") } }, select: { id: true, name: true } })]);
//     const originIdsOf = (origin: string) => page.filter(movement => movement.origin === origin && movement.originId).map(movement => movement.originId as string);
//     const [items, goodsReceipts, purchaseRequests] = await Promise.all([db.orderItem.findMany({ where: { id: { in: originIdsOf("SERVICE") } }, select: { id: true, orderId: true } }), db.goodsReceipt.findMany({ where: { id: { in: originIdsOf("PURCHASE") } }, select: { id: true, orderId: true, number: true } }), db.purchaseReturn.findMany({ where: { id: { in: originIdsOf("PURCHASE_RETURN") } }, select: { id: true, orderId: true, number: true } })]);
//     const productById = new Map(prods.map(product => [product.id, product])), warehouseNameById = new Map(warehouses.map(warehouse => [warehouse.id, `${warehouse.branch.name} – ${warehouse.name}`])), userNameById = new Map(users.map(user => [user.id, user.name]));
//     const link = (origin: string, id: string | null): string => { if (!id) return "";
//       if (origin === "SALE" || origin === "RETURN") return `/dashboard/pos/receipt/${id}`;
//       if (origin === "SERVICE") { const i = items.find(item => item.id === id); return i ? `/dashboard/services/${i.orderId}` : ""; }
//       if (origin === "PURCHASE") { const goodsReceiptValue = goodsReceipts.find(goodsReceipt => goodsReceipt.id === id); return goodsReceiptValue ? `/dashboard/purchasing/${goodsReceiptValue.orderId}` : ""; }
//       if (origin === "PURCHASE_RETURN") { const purchaseRequisition = purchaseRequests.find(purchaseRequest => purchaseRequest.id === id); return purchaseRequisition ? `/dashboard/purchasing/${purchaseRequisition.orderId}` : ""; }
//       return ""; };
//     return { next: rows.length > 100 ? page[99].id : null, rows: page.map(movement => { const signedQuantity = signedQty(movement.type, Number(movement.quantity)), product = productById.get(movement.productId);
//       return { id: movement.id, date: movement.createdAt.toISOString().slice(0, 16).replace("T", " "), product: product ? `${product.name} (${product.sku})` : movement.productId, warehouse: warehouseNameById.get(movement.warehouseId) ?? "", type: movement.type, origin: movement.origin, qty: signedQuantity, unitCost: Number(movement.unitCost), value: signedQuantity * Number(movement.unitCost), user: userNameById.get(movement.createdBy) ?? "", link: link(movement.origin, movement.originId) }; }) };
//   });
// }
