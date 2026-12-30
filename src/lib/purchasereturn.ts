// import { postEntry } from "./accounting";
// import { stockOut } from "./inventory";
// import { toDecimal, formatNumber, acctByCode, ensureAccount, rateFor, journalLine, type Tx } from "./ledger";
// import { assertCashAccountBranch } from "./cashaccess";
// /** Goods sent back to the supplier. Stock leaves at its carrying cost; AP is reduced at the PO price; any gap goes to 5500 Purchase Price Variance. Optional cash refund if the order was overpaid. */
// export async function returnToSupplier(tx: Tx, input: { orderId: string; businessId: string; userId: string; notes?: string; items: { orderItemId: string; qty: number }[]; refundAmount?: number; financialAccountId?: string }) {
//   const purchaseOrder = await tx.purchaseOrder.findFirstOrThrow({ where: { id: input.orderId, businessId: input.businessId }, include: { items: true } });
//   if (!["PARTIALLY_RECEIVED", "RECEIVED"].includes(purchaseOrder.status)) throw new Error("Nothing received on this order yet");
//   if (!input.items.length || new Set(input.items.map(i => i.orderItemId)).size !== input.items.length) throw new Error("Invalid return lines");
//   const byId = new Map(purchaseOrder.items.map(i => [i.id, i])), primary = (await tx.business.findUniqueOrThrow({ where: { id: input.businessId } })).primaryCurrency, rate = await rateFor(tx, input.businessId, purchaseOrder.currency);
//   const count = await tx.purchaseReturn.count({ where: { businessId: input.businessId } });
//   const purchaseReturn = await tx.purchaseReturn.create({ data: { businessId: input.businessId, number: formatNumber("PR", count + 1), orderId: purchaseOrder.id, value: 0, notes: input.notes, createdBy: input.userId } });
//   let value = toDecimal(0), cost = toDecimal(0);
//   for (const i of input.items) {
//     const orderItem = byId.get(i.orderItemId); if (!orderItem) throw new Error("Line not in order");
//     if (toDecimal(i.qty).lte(0) || toDecimal(i.qty).gt(orderItem.received.sub(orderItem.returned))) throw new Error("Return quantity exceeds what was received");
//     cost = cost.add(await stockOut(tx, { businessId: input.businessId, warehouseId: purchaseOrder.warehouseId, productId: orderItem.productId, qty: i.qty, origin: "PURCHASE_RETURN", originId: purchaseReturn.id, userId: input.userId }));
//     value = value.add(toDecimal(i.qty).mul(orderItem.unitCost));
//     await tx.purchaseOrderItem.update({ where: { id: orderItem.id }, data: { returned: { increment: i.qty } } });
//     await tx.purchaseReturnItem.create({ data: { returnId: purchaseReturn.id, orderItemId: orderItem.id, productId: orderItem.productId, quantity: i.qty, unitCost: orderItem.unitCost } });
//   }
//   const apPrimary = value.mul(rate).toDecimalPlaces(2), diff = cost.sub(apPrimary);
//   const lines = [journalLine(await acctByCode(tx, input.businessId, "2000"), "debit", value, purchaseOrder.currency, rate), journalLine(await acctByCode(tx, input.businessId, "1200"), "credit", cost, primary, 1)];
//   if (!diff.isZero()) { const varianceAccountId = await ensureAccount(tx, input.businessId, "5500", "Purchase Price Variance", "EXPENSE"); lines.push(diff.gt(0) ? journalLine(varianceAccountId, "debit", diff, primary, 1) : journalLine(varianceAccountId, "credit", diff.abs(), primary, 1)); }
//   await postEntry(tx, { businessId: input.businessId, branchId: purchaseOrder.branchId, description: `Supplier return ${purchaseReturn.number} (${purchaseOrder.number})`, source: "PURCHASE_RETURN", sourceId: purchaseReturn.id, createdBy: input.userId, lines });
//   const afterReceived = purchaseOrder.receivedValue.sub(value), refund = input.refundAmount ?? 0;
//   if (refund > 0) {
//     if (!input.financialAccountId) throw new Error("Choose the account receiving the refund");
//     if (toDecimal(refund).gt(purchaseOrder.paid.sub(afterReceived))) throw new Error("Refund exceeds the amount overpaid after this return");
//     const financialAccount = await tx.financialAccount.findFirstOrThrow({ where: { id: input.financialAccountId, businessId: input.businessId } });
//     if (financialAccount.currency !== purchaseOrder.currency) throw new Error("CURRENCY_MISMATCH");
//     assertCashAccountBranch(financialAccount, purchaseOrder.branchId);
//     await postEntry(tx, { businessId: input.businessId, branchId: purchaseOrder.branchId, description: `Supplier refund ${purchaseOrder.number}`, source: "PURCHASE_REFUND", sourceId: purchaseOrder.id, createdBy: input.userId,
//       lines: [journalLine(financialAccount.chartAccountId, "debit", refund, purchaseOrder.currency, rate, financialAccount.id), journalLine(await acctByCode(tx, input.businessId, "2000"), "credit", refund, purchaseOrder.currency, rate)] });
//     await tx.purchasePayment.create({ data: { orderId: purchaseOrder.id, amount: -refund, currency: purchaseOrder.currency, financialAccountId: financialAccount.id, reference: "REFUND " + purchaseReturn.number, createdBy: input.userId } });
//   }
//   await tx.purchaseOrder.update({ where: { id: purchaseOrder.id }, data: { receivedValue: { decrement: value }, paid: { decrement: refund } } });
//   await tx.purchaseReturn.update({ where: { id: purchaseReturn.id }, data: { value } });
//   return { number: purchaseReturn.number, value: value.toNumber() };
// }
