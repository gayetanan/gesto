// import { Prisma } from "../generated/prisma/client";
// import { postEntry, reverseEntry } from "./accounting";
// import { netExTax } from "./tax";
// import { stockOut, release } from "./inventory";
// type Tx = Prisma.TransactionClient;
// const toDecimal = (value: Prisma.Decimal | number | string) => new Prisma.Decimal(value);
// import { resolveMaterials, type MaterialLine } from "./materials";
// import { assertCashAccountBranch } from "./cashaccess";
// export { resolveMaterials };
// export type { MaterialConfig as MatCfg, MaterialLine as Mat } from "./materials";
// export type LineIn = { serviceId: string; qty: number; unitPrice?: number; description?: string; manual?: MaterialLine[]; extra?: MaterialLine[] };
// /** Prepare liy sèvis yon kòmand (pri, taks, materyèl) apre verifikasyon katalòg la. */
// export async function buildServiceItems(tx: Tx, input: { businessId: string; canEditPrice: boolean; lines: LineIn[]; branchId?: string }) {
//   const ids = [...new Set(input.lines.map(line => line.serviceId))];
//   const svcs = await tx.service.findMany({ where: { id: { in: ids }, businessId: input.businessId, active: true }, include: { materials: true } });
//   if (svcs.length !== ids.length) throw new Error("Invalid service");
//   const map = new Map(svcs.map(service => [service.id, service]));
//   const items = input.lines.map(line => {
//     const service = map.get(line.serviceId)!, def = Number(service.defaultPrice);
//     if (input.branchId && service.branchIds.length && !service.branchIds.includes(input.branchId)) throw new Error(`Service "${service.name}" is not offered in this branch`);
//     if (line.unitPrice !== undefined && line.unitPrice !== def && !input.canEditPrice) throw new Error("FORBIDDEN: price edit");
//     const materials = resolveMaterials(service.materials.map(material => ({ productId: material.productId, quantity: Number(material.quantity), mode: material.mode })), line.qty, line.manual, line.extra);
//     return { kind: "SERVICE" as const, serviceId: service.id, description: line.description || service.name, qty: line.qty, unitPrice: line.unitPrice ?? def, taxable: service.taxable, materials };
//   });
//   const pids = [...new Set(items.flatMap(i => i.materials.map(material => material.productId)))];
//   if ((await tx.product.count({ where: { id: { in: pids }, businessId: input.businessId, children: { none: {} } } })) !== pids.length) throw new Error("Invalid material product");
//   return items;
// }

// const code = async (tx: Tx, businessId: string, currency: string) => (await tx.chartOfAccount.findUniqueOrThrow({ where: { businessId_code: { businessId, code: currency } } })).id;

// /** Mete estati kòmand lan ajou dapre estati liy sèvis li yo. */
// async function syncOrderStatus(tx: Tx, orderId: string) {
//   const orderItems = (await tx.orderItem.findMany({ where: { orderId, kind: "SERVICE" } })).map(i => i.serviceStatus ?? "PENDING");
//   const live = orderItems.filter(status => !["CANCELLED", "REFUNDED"].includes(status)); if (!live.length) { await tx.order.update({ where: { id: orderId }, data: { status: "CANCELLED" } }); return; }
//   const status = live.every(status => status === "DELIVERED") ? "DELIVERED" : live.every(status => ["COMPLETED", "DELIVERED"].includes(status)) ? "READY" : live.some(status => status !== "PENDING") ? "PROCESSING" : "PLACED";
//   await tx.order.update({ where: { id: orderId }, data: { status } });
// }

// /** Completion consumes reserved materials (actual qty may differ from planned), removes stock and books COGS: Dr 5000 / Cr 1200. */
// export async function completeService(tx: Tx, input: { orderItemId: string; businessId: string; userId: string; used?: MaterialLine[] }) {
//   const orderItem = await tx.orderItem.findFirstOrThrow({ where: { id: input.orderItemId, kind: "SERVICE", order: { businessId: input.businessId } }, include: { materials: true, order: true } });
//   if (!["PENDING", "IN_PROGRESS"].includes(orderItem.serviceStatus ?? "")) throw new Error("Service not completable in status " + orderItem.serviceStatus);
//   const defWh = await tx.warehouse.findFirstOrThrow({ where: { businessId: input.businessId, branchId: orderItem.order.branchId } });
//   const usedMap = new Map((input.used ?? []).map(usage => [usage.productId, usage.qty]));
//   const targets = new Map<string, number>();
//   for (const usage of orderItem.materials) targets.set(usage.productId, usedMap.get(usage.productId) ?? Number(usage.plannedQty));
//   for (const [productId, quantity] of usedMap) if (!targets.has(productId)) targets.set(productId, quantity);
//   let cogs = toDecimal(0);
//   for (const [productId, quantity] of targets) {
//     const res = await tx.stockReservation.findFirst({ where: { originId: orderItem.id, productId, status: "ACTIVE" } });
//     const base = { businessId: input.businessId, productId, qty: quantity, origin: "SERVICE", originId: orderItem.id, userId: input.userId };
//     let cost = toDecimal(0);
//     if (res && toDecimal(quantity).equals(res.quantity)) cost = await stockOut(tx, { ...base, warehouseId: res.warehouseId, reservationId: res.id });
//     else { if (res) await release(tx, res.id); if (quantity > 0) cost = await stockOut(tx, { ...base, warehouseId: res?.warehouseId ?? defWh.id }); }
//     const unit = quantity > 0 ? cost.div(quantity) : toDecimal(0), existing = orderItem.materials.find(material => material.productId === productId);
//     if (existing) await tx.serviceMaterialUsage.update({ where: { id: existing.id }, data: { usedQty: quantity, unitCost: unit } });
//     else await tx.serviceMaterialUsage.create({ data: { orderItemId: orderItem.id, productId, plannedQty: 0, usedQty: quantity, unitCost: unit } });
//     cogs = cogs.add(cost);
//   }
//   if (cogs.gt(0)) await postEntry(tx, { businessId: input.businessId, branchId: orderItem.order.branchId, description: `Service COGS ${orderItem.order.number}`, source: "SERVICE_COGS", sourceId: orderItem.id, createdBy: input.userId, lines: [
//     { accountId: await code(tx, input.businessId, "5000"), debit: cogs.toString(), currency: orderItem.order.currency }, { accountId: await code(tx, input.businessId, "1200"), credit: cogs.toString(), currency: orderItem.order.currency }] });
//   await tx.orderItem.update({ where: { id: orderItem.id }, data: { serviceStatus: "COMPLETED" } });
//   await syncOrderStatus(tx, orderItem.orderId);
// }

// /** Fè yon sèvis pase nan pwochen etap (an kou, livre). */
// export async function advanceService(tx: Tx, input: { orderItemId: string; businessId: string; to: "IN_PROGRESS" | "DELIVERED" }) {
//   const orderItem = await tx.orderItem.findFirstOrThrow({ where: { id: input.orderItemId, kind: "SERVICE", order: { businessId: input.businessId } } });
//   const from = input.to === "IN_PROGRESS" ? "PENDING" : "COMPLETED";
//   if (orderItem.serviceStatus !== from) throw new Error(`Invalid status ${orderItem.serviceStatus}`);
//   await tx.orderItem.update({ where: { id: orderItem.id }, data: { serviceStatus: input.to } });
//   await syncOrderStatus(tx, orderItem.orderId);
// }

// /** Only unpaid, untouched, service-only orders: releases reservations and reverses the revenue entry (no deletion). */
// export async function cancelServiceOrder(tx: Tx, input: { orderId: string; businessId: string; userId: string; reason: string }) {
//   const order = await tx.order.findFirstOrThrow({ where: { id: input.orderId, businessId: input.businessId }, include: { items: true } });
//   if (order.paid.gt(0)) throw new Error("Order has payments – refund first");
//   if (order.status === "CANCELLED") throw new Error("Already cancelled");
//   if (order.items.some(i => i.kind !== "SERVICE" || i.serviceStatus !== "PENDING")) throw new Error("Only untouched service-only orders can be cancelled");
//   for (const reservation of await tx.stockReservation.findMany({ where: { originId: { in: order.items.map(i => i.id) }, status: "ACTIVE" } })) await release(tx, reservation.id);
//   const journalEntry = await tx.journalEntry.findFirst({ where: { businessId: input.businessId, source: "ORDER", sourceId: order.id } });
//   if (journalEntry) await reverseEntry(tx, journalEntry.id, input.userId, input.reason);
//   await tx.orderItem.updateMany({ where: { orderId: order.id }, data: { serviceStatus: "CANCELLED" } });
//   await tx.order.update({ where: { id: order.id }, data: { status: "CANCELLED" } });
// }

// /** Net value of one line after the order-level discount (proportional). */
// export const lineNet = (lineTotal: Prisma.Decimal | number | string, orderTotal: Prisma.Decimal | number | string, orderSubtotal: Prisma.Decimal | number | string) =>
//   toDecimal(orderSubtotal).gt(0) ? toDecimal(lineTotal).mul(orderTotal).div(orderSubtotal).toDecimalPlaces(2) : toDecimal(lineTotal);

// /** Refund / cancel ONE service line, at any stage. Pending/in-progress: reservations are released and the line is CANCELLED.
//  *  Completed/delivered: materials were consumed (cost stays), the line becomes REFUNDED. Revenue is reversed (Dr 4100 / Cr 1100), then the optional cash payout (Dr 1100 / Cr bank). */
// export async function refundServiceItem(tx: Tx, input: { orderItemId: string; businessId: string; userId: string; refundAmount: number; financialAccountId?: string; reason?: string }) {
//   const orderItem = await tx.orderItem.findFirstOrThrow({ where: { id: input.orderItemId, kind: "SERVICE", order: { businessId: input.businessId } }, include: { order: true } }), order = orderItem.order, state = orderItem.serviceStatus ?? "PENDING";
//   if (["CANCELLED", "REFUNDED"].includes(state)) throw new Error("Line already refunded or cancelled");
//   const rev = toDecimal(netExTax(Number(orderItem.total), 1, 1, Number(order.subtotal), Number(order.discount))), taxD = orderItem.tax, net = rev.add(taxD), consumed = ["COMPLETED", "DELIVERED"].includes(state);
//   if (!consumed) for (const reservation of await tx.stockReservation.findMany({ where: { originId: orderItem.id, status: "ACTIVE" } })) await release(tx, reservation.id);
//   if (net.gt(0)) await postEntry(tx, { businessId: input.businessId, branchId: order.branchId, description: `Service line refund ${order.number}`, source: "SERVICE_REFUND", sourceId: orderItem.id, createdBy: input.userId, lines: [
//     { accountId: await code(tx, input.businessId, "4100"), debit: rev.toString(), currency: order.currency },
//     ...(taxD.gt(0) ? [{ accountId: (await tx.chartOfAccount.upsert({ where: { businessId_code: { businessId: input.businessId, code: "2300" } }, update: {}, create: { businessId: input.businessId, code: "2300", name: "Sales Tax Payable", type: "LIABILITY" } })).id, debit: taxD.toString(), currency: order.currency }] : []),
//     { accountId: await code(tx, input.businessId, "1100"), credit: net.toString(), currency: order.currency }].filter(line => Number(line.debit ?? line.credit) !== 0) });
//   const newTotal = order.total.sub(net), refundable = order.paid.sub(newTotal).gt(0) ? order.paid.sub(newTotal) : toDecimal(0);
//   if (toDecimal(input.refundAmount).gt(refundable)) throw new Error(`Refund exceeds refundable amount (${refundable})`);
//   if (input.refundAmount > 0) {
//     if (!input.financialAccountId) throw new Error("Choose the account paying the refund");
//     const financialAccount = await tx.financialAccount.findFirstOrThrow({ where: { id: input.financialAccountId, businessId: input.businessId } });
//     if (financialAccount.currency !== order.currency) throw new Error("CURRENCY_MISMATCH");
//     assertCashAccountBranch(financialAccount, order.branchId);
//     await postEntry(tx, { businessId: input.businessId, branchId: order.branchId, description: `Refund ${order.number}`, source: "REFUND", sourceId: order.id, createdBy: input.userId, lines: [
//       { accountId: await code(tx, input.businessId, "1100"), debit: input.refundAmount, currency: order.currency }, { accountId: financialAccount.chartAccountId, credit: input.refundAmount, currency: order.currency, financialAccountId: financialAccount.id }] });
//     await tx.refund.create({ data: { businessId: input.businessId, orderId: order.id, amount: input.refundAmount, reason: input.reason, createdBy: input.userId } });
//   }
//   const paid = order.paid.sub(input.refundAmount);
//   await tx.orderItem.update({ where: { id: orderItem.id }, data: { serviceStatus: consumed ? "REFUNDED" : "CANCELLED" } });
//   await tx.order.update({ where: { id: order.id }, data: { total: newTotal, subtotal: order.subtotal.sub(orderItem.total), discount: order.discount.sub(orderItem.total.sub(rev)).lt(0) ? 0 : order.discount.sub(orderItem.total.sub(rev)), tax: order.tax.sub(taxD).lt(0) ? 0 : order.tax.sub(taxD), paid, paymentStatus: newTotal.lte(0) ? "REFUNDED" : paid.gte(newTotal) ? "PAID" : paid.gt(0) ? "PARTIALLY_PAID" : "UNPAID" } });
//   await syncOrderStatus(tx, order.id);
//   return { net: net.toNumber(), refunded: input.refundAmount };
// }
