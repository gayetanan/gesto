// import { postEntry } from "./accounting";
// import { stockIn } from "./inventory";
// import { toDecimal, acctByCode, ensureAccount, journalLine, type Tx } from "./ledger";
// import { netExTax, taxShare } from "./tax";
// import { assertCashAccountBranch } from "./cashaccess";
// type ReturnLine = { orderItemId: string; qty: number; restock: boolean };

// /** Kantite ki deja retounen pou chak liy yon kòmand. */
// export async function returnedQty(tx: Tx, orderId: string) {
//   const returnedByItem = new Map<string, number>();
//   for (const previousReturn of await tx.salesReturn.findMany({ where: { orderId } })) for (const i of previousReturn.items as ReturnLine[]) returnedByItem.set(i.orderItemId, (returnedByItem.get(i.orderItemId) ?? 0) + i.qty);
//   return returnedByItem;
// }
// /** Product return + optional cash refund. Reverses revenue (Dr 4000 / Cr 1100), restocks at the original cost (Dr 1200 / Cr 5000), then pays out (Dr 1100 / Cr bank). */
// export async function processReturn(tx: Tx, input: { orderId: string; businessId: string; userId: string; items: ReturnLine[]; refundAmount: number; financialAccountId?: string; reason?: string }) {
//   const order = await tx.order.findFirstOrThrow({ where: { id: input.orderId, businessId: input.businessId }, include: { items: true } });
//   if (order.status === "CANCELLED") throw new Error("Order is cancelled");
//   const done = await returnedQty(tx, order.id), byId = new Map(order.items.map(i => [i.id, i]));
//   if (!input.items.length || new Set(input.items.map(i => i.orderItemId)).size !== input.items.length) throw new Error("Invalid return lines");
//   let value = toDecimal(0), cost = toDecimal(0), exTax = 0, taxBack = 0;
//   for (const returnLine of input.items) {
//     const it = byId.get(returnLine.orderItemId); if (!it || it.kind !== "PRODUCT" || !it.productId) throw new Error("Only product lines can be returned here");
//     if (toDecimal(returnLine.qty).lte(0) || toDecimal(returnLine.qty).gt(it.quantity.sub(done.get(it.id) ?? 0))) throw new Error("Return quantity exceeds what was sold");
//     value = value.add(toDecimal(returnLine.qty).mul(it.total.div(it.quantity)));
//     exTax += netExTax(Number(it.total), returnLine.qty, Number(it.quantity), Number(order.subtotal), Number(order.discount)); taxBack += taxShare(Number(it.tax), returnLine.qty, Number(it.quantity));
//     if (returnLine.restock) {
//       const stockMovement = await tx.stockMovement.findFirst({ where: { businessId: input.businessId, origin: "SALE", originId: order.id, productId: it.productId }, orderBy: { createdAt: "asc" } });
//       if (!stockMovement) throw new Error("Original stock movement not found");
//       await stockIn(tx, { businessId: input.businessId, warehouseId: stockMovement.warehouseId, productId: it.productId, qty: returnLine.qty, unitCost: stockMovement.unitCost.toString(), origin: "RETURN", originId: order.id, userId: input.userId });
//       cost = cost.add(toDecimal(returnLine.qty).mul(stockMovement.unitCost));
//     }
//   }
//   // revenue after the order discount (Dr 4000) + the sales tax collected on those units (Dr 2300) / Cr 1100
//   const currency = order.currency, rev = toDecimal(exTax).toDecimalPlaces(2), taxD = toDecimal(taxBack).toDecimalPlaces(2), net = rev.add(taxD);
//   const lines = [journalLine(await acctByCode(tx, input.businessId, "1100"), "credit", net, currency, 1)];
//   if (rev.gt(0)) lines.push(journalLine(await acctByCode(tx, input.businessId, "4000"), "debit", rev, currency, 1));
//   if (taxD.gt(0)) lines.push(journalLine(await ensureAccount(tx, input.businessId, "2300", "Sales Tax Payable", "LIABILITY"), "debit", taxD, currency, 1));
//   const roundedCost = cost.toDecimalPlaces(2);
//   if (roundedCost.gt(0)) lines.push(journalLine(await acctByCode(tx, input.businessId, "1200"), "debit", roundedCost, currency, 1), journalLine(await acctByCode(tx, input.businessId, "5000"), "credit", roundedCost, currency, 1));
//   await postEntry(tx, { businessId: input.businessId, branchId: order.branchId, description: `Sales return ${order.number}`, source: "SALES_RETURN", sourceId: order.id, createdBy: input.userId, lines });
//   const newTotal = order.total.sub(net), refundable = order.paid.sub(newTotal).gt(0) ? order.paid.sub(newTotal) : toDecimal(0);
//   if (toDecimal(input.refundAmount).gt(refundable)) throw new Error(`Refund exceeds refundable amount (${refundable})`);
//   if (input.refundAmount > 0) {
//     if (!input.financialAccountId) throw new Error("Choose the account paying the refund");
//     const financialAccount = await tx.financialAccount.findFirstOrThrow({ where: { id: input.financialAccountId, businessId: input.businessId } });
//     if (financialAccount.currency !== currency) throw new Error("CURRENCY_MISMATCH");
//     assertCashAccountBranch(financialAccount, order.branchId);
//     await postEntry(tx, { businessId: input.businessId, branchId: order.branchId, description: `Refund ${order.number}`, source: "REFUND", sourceId: order.id, createdBy: input.userId,
//       lines: [journalLine(await acctByCode(tx, input.businessId, "1100"), "debit", input.refundAmount, currency, 1), journalLine(financialAccount.chartAccountId, "credit", input.refundAmount, currency, 1, financialAccount.id)] });
//     await tx.refund.create({ data: { businessId: input.businessId, orderId: order.id, amount: input.refundAmount, reason: input.reason, createdBy: input.userId } });
//   }
//   await tx.salesReturn.create({ data: { businessId: input.businessId, orderId: order.id, items: input.items as any, restock: input.items.some(i => i.restock) } });
//   const paid = order.paid.sub(input.refundAmount);
//   await tx.order.update({ where: { id: order.id }, data: { total: newTotal, subtotal: order.subtotal.sub(value), discount: order.discount.sub(value.sub(rev)).lt(0) ? 0 : order.discount.sub(value.sub(rev)), tax: order.tax.sub(taxD).lt(0) ? 0 : order.tax.sub(taxD), paid, paymentStatus: newTotal.lte(0) ? "REFUNDED" : paid.gte(newTotal) ? "PAID" : paid.gt(0) ? "PARTIALLY_PAID" : "UNPAID" } });
//   return { net, refunded: input.refundAmount };
// }
