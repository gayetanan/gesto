// import { AppError } from "@/lib/app-error";
// import { postEntry } from "./accounting";
// import { adjustStock } from "./inventory";
// import { acctByCode, type Tx } from "./ledger";
// /** Stock adjustment with its journal entry (loss: Dr 5100 / Cr 1200 ; gain: Dr 1200 / Cr 5100), booked on the warehouse's branch. Shared by the action and the approval executor. */
// export async function adjustStockPosted(tx: Tx, input: { businessId: string; warehouseId: string; productId: string; delta: number; reason: string; userId: string }) {
//   const [product, warehouse, business] = await Promise.all([tx.product.findFirstOrThrow({ where: { id: input.productId, businessId: input.businessId }, include: { _count: { select: { children: true } } } }),
//     tx.warehouse.findFirstOrThrow({ where: { id: input.warehouseId, businessId: input.businessId } }), tx.business.findUniqueOrThrow({ where: { id: input.businessId } })]);
//   if (product._count.children) throw new AppError("This product has variants – manage stock on each variant");
//   if (!warehouse.active) throw new AppError("This warehouse is inactive");
//   const val = Number(await adjustStock(tx, { businessId: input.businessId, warehouseId: warehouse.id, productId: product.id, delta: input.delta, userId: input.userId }));
//   if (val !== 0) { const inventory = await acctByCode(tx, input.businessId, "1200"), lossAccountId = await acctByCode(tx, input.businessId, "5100"), primaryCurrency = business.primaryCurrency, amount = Math.abs(val);
//     await postEntry(tx, { businessId: input.businessId, branchId: warehouse.branchId, description: `Stock adjustment ${product.sku}: ${input.reason}`, source: "STOCK_ADJUST", sourceId: product.id, createdBy: input.userId,
//       lines: val < 0 ? [{ accountId: lossAccountId, debit: amount, currency: primaryCurrency }, { accountId: inventory, credit: amount, currency: primaryCurrency }] : [{ accountId: inventory, debit: amount, currency: primaryCurrency }, { accountId: lossAccountId, credit: amount, currency: primaryCurrency }] }); }
//   return { value: val, sku: product.sku, name: product.name, branchId: warehouse.branchId };
// }
