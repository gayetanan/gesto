// import type { Tx } from "./ledger";
// /** Business-wide (userId null) or per-user notification; identical unread messages are not duplicated. */
// export async function notify(tx: Tx, input: { businessId: string; type: string; message: string; userId?: string }) {
//   if (await tx.notification.findFirst({ where: { businessId: input.businessId, type: input.type, message: input.message, read: false } })) return;
//   await tx.notification.create({ data: { businessId: input.businessId, type: input.type, message: input.message, userId: input.userId } });
// }
// /** Kreye notifikasyon pou pwodui ki anba nivo stock minimòm. */
// export async function checkLowStock(tx: Tx, businessId: string, warehouseId: string, productIds?: string[]) {
//   const stocks = await tx.stock.findMany({ where: { businessId, warehouseId, ...(productIds ? { productId: { in: productIds } } : {}) }, include: { product: true } });
//   let created = 0;
//   for (const stock of stocks) { const avail = Number(stock.quantity) - Number(stock.reserved), min = Number(stock.product.minStock);
//     if (min > 0 && avail <= min) { await notify(tx, { businessId, type: "LOW_STOCK", message: `Low stock: ${stock.product.name} (${avail})` }); created++; } }
//   return created;
// }
