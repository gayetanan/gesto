// import { AppError } from "@/lib/app-error";
// import { Prisma } from "../generated/prisma/client";
// const toDecimal = (value: Prisma.Decimal | number | string) => new Prisma.Decimal(value);

// /** Jwenn (oswa kreye) liy stock yon pwodui nan yon depo. */
// async function getStock(tx: Prisma.TransactionClient, businessId: string, warehouseId: string, productId: string) {
//   return tx.stock.upsert({ where: { warehouseId_productId: { warehouseId, productId } }, update: {}, create: { businessId, warehouseId, productId } });
// }
// /** Stock In with Weighted Average Cost. extraCost = transport + customs + other acquisition expenses (allocated). */
// export async function stockIn(tx: Prisma.TransactionClient, input: { businessId: string; warehouseId: string; productId: string; qty: number | string; unitCost: number | string; extraCost?: number | string; origin: string; originId?: string; userId: string }) {
//   const stock = await getStock(tx, input.businessId, input.warehouseId, input.productId);
//   const quantity = toDecimal(input.qty), real = toDecimal(input.unitCost).add(toDecimal(input.extraCost ?? 0).div(quantity));
//   const newQty = stock.quantity.add(quantity);
//   const avg = stock.quantity.mul(stock.avgCost).add(quantity.mul(real)).div(newQty);
//   await tx.stock.update({ where: { id: stock.id }, data: { quantity: newQty, avgCost: avg } });
//   await tx.stockMovement.create({ data: { businessId: input.businessId, warehouseId: input.warehouseId, productId: input.productId, type: "IN", quantity: quantity, unitCost: real, origin: input.origin, originId: input.originId, createdBy: input.userId } });
//   return real;
// }
// /** Rezève stock pou yon kòmand (pa ka depase stock disponib). */
// export async function reserve(tx: Prisma.TransactionClient, input: { businessId: string; warehouseId: string; productId: string; qty: number | string; originId: string }) {
//   const stock = await getStock(tx, input.businessId, input.warehouseId, input.productId);
//   if (stock.quantity.sub(stock.reserved).lt(input.qty)) throw new AppError("INSUFFICIENT_STOCK");
//   await tx.stock.update({ where: { id: stock.id }, data: { reserved: stock.reserved.add(input.qty) } });
//   return tx.stockReservation.create({ data: { businessId: input.businessId, warehouseId: input.warehouseId, productId: input.productId, quantity: toDecimal(input.qty), originId: input.originId } });
// }
// /** Libere yon rezèvasyon stock ki toujou aktif. */
// export async function release(tx: Prisma.TransactionClient, reservationId: string) {
//   const stockReservation = await tx.stockReservation.findUniqueOrThrow({ where: { id: reservationId } });
//   if (stockReservation.status !== "ACTIVE") return;
//   const stock = await getStock(tx, stockReservation.businessId, stockReservation.warehouseId, stockReservation.productId);
//   await tx.stock.update({ where: { id: stock.id }, data: { reserved: stock.reserved.sub(stockReservation.quantity) } });
//   await tx.stockReservation.update({ where: { id: stockReservation.id }, data: { status: "RELEASED" } });
// }
// /** Stock Out (sale or service consumption). Returns COGS = qty * avgCost. Consumes reservation if given. */
// export async function stockOut(tx: Prisma.TransactionClient, input: { businessId: string; warehouseId: string; productId: string; qty: number | string; origin: string; originId?: string; userId: string; reservationId?: string }) {
//   const stock = await getStock(tx, input.businessId, input.warehouseId, input.productId);
//   const quantity = toDecimal(input.qty);
//   let reserved = stock.reserved;
//   if (input.reservationId) {
//     const stockReservation = await tx.stockReservation.findUniqueOrThrow({ where: { id: input.reservationId } });
//     reserved = reserved.sub(stockReservation.quantity);
//     await tx.stockReservation.update({ where: { id: stockReservation.id }, data: { status: "CONSUMED" } });
//   } else if (stock.quantity.sub(stock.reserved).lt(quantity)) throw new AppError("INSUFFICIENT_STOCK");
//   if (stock.quantity.lt(quantity)) throw new AppError("INSUFFICIENT_STOCK");
//   await tx.stock.update({ where: { id: stock.id }, data: { quantity: stock.quantity.sub(quantity), reserved } });
//   await tx.stockMovement.create({ data: { businessId: input.businessId, warehouseId: input.warehouseId, productId: input.productId, type: "OUT", quantity: quantity, unitCost: stock.avgCost, origin: input.origin, originId: input.originId, createdBy: input.userId } });
//   return quantity.mul(stock.avgCost).toDecimalPlaces(2);
// }

// /** Manual adjustment (signed delta). Returns signed value at average cost. Cannot drop below reserved quantity. */
// export async function adjustStock(tx: Prisma.TransactionClient, input: { businessId: string; warehouseId: string; productId: string; delta: number | string; userId: string }) {
//   const stock = await getStock(tx, input.businessId, input.warehouseId, input.productId);
//   const delta = toDecimal(input.delta), newQuantity = stock.quantity.add(delta);
//   if (newQuantity.lt(stock.reserved)) throw new AppError("ADJUST_BELOW_RESERVED_OR_NEGATIVE");
//   await tx.stock.update({ where: { id: stock.id }, data: { quantity: newQuantity } });
//   await tx.stockMovement.create({ data: { businessId: input.businessId, warehouseId: input.warehouseId, productId: input.productId, type: "ADJUST", quantity: delta, unitCost: stock.avgCost, origin: "ADJUSTMENT", createdBy: input.userId } });
//   return delta.mul(stock.avgCost).toDecimalPlaces(2);
// }
// /** Transfer between warehouses of the same business; keeps the average cost. */
// export async function transferStock(tx: Prisma.TransactionClient, input: { businessId: string; fromWarehouseId: string; toWarehouseId: string; productId: string; qty: number | string; userId: string }) {
//   if (input.fromWarehouseId === input.toWarehouseId) throw new AppError("SAME_WAREHOUSE");
//   const src = await getStock(tx, input.businessId, input.fromWarehouseId, input.productId);
//   await stockOut(tx, { businessId: input.businessId, warehouseId: input.fromWarehouseId, productId: input.productId, qty: input.qty, origin: "TRANSFER", userId: input.userId });
//   await stockIn(tx, { businessId: input.businessId, warehouseId: input.toWarehouseId, productId: input.productId, qty: input.qty, unitCost: src.avgCost.toString(), origin: "TRANSFER", userId: input.userId });
// }
