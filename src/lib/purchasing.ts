// import { Prisma } from "../generated/prisma/client";
// import { postEntry, latestRate } from "./accounting";
// import { stockIn } from "./inventory";
// import { assertCashAccountBranch } from "./cashaccess";
// type Tx = Prisma.TransactionClient;
// type NumericInput = Prisma.Decimal | number | string;
// const toDecimal = (value: NumericInput) => new Prisma.Decimal(value);
// const formatNumber = (prefix: string, sequence: number) => `${prefix}-${String(sequence).padStart(6, "0")}`;

// /** Share of the not-yet-allocated extra expenses that lands on this receipt (pro-rata by value; exact on the last receipt). */
// export function allocateExtra(extraRemaining: NumericInput, remainingValue: NumericInput, receiptValue: NumericInput) {
//   const remaining = toDecimal(remainingValue);
//   if (remaining.lte(0) || toDecimal(extraRemaining).lte(0)) return toDecimal(0);
//   if (toDecimal(receiptValue).gte(remaining)) return toDecimal(extraRemaining);
//   return toDecimal(extraRemaining).mul(receiptValue).div(remaining).toDecimalPlaces(2);
// }

// const accountIdByCode = async (tx: Tx, businessId: string, code: string) => (await tx.chartOfAccount.findUniqueOrThrow({ where: { businessId_code: { businessId, code } } })).id;
// const goodsInTransitAccountId = async (tx: Tx, businessId: string) => (await tx.chartOfAccount.upsert({ where: { businessId_code: { businessId, code: "1250" } }, update: {},
//   create: { businessId, code: "1250", name: "Goods in Transit / Purchase Costs", type: "ASSET" } })).id;
// /** To pou konvèti yon deviz an deviz prensipal antrepriz la. */
// async function rateFor(tx: Tx, businessId: string, currency: string) {
//   const business = await tx.business.findUniqueOrThrow({ where: { id: businessId } });
//   return latestRate(tx, businessId, currency, business.primaryCurrency);
// }
// const journalLine = (accountId: string, side: "debit" | "credit", amount: NumericInput, currency: string, rate: NumericInput, financialAccountId?: string) => ({ accountId, [side]: amount.toString(), currency, rate: rate.toString(), ...(financialAccountId ? { financialAccountId } : {}) });

// /** Kreye yon PO ak liy li yo apre verifikasyon depo, founisè, pwodui. */
// export async function createPO(tx: Tx, input: { businessId: string; warehouseId: string; supplierId: string; currency: string; paymentType: "CASH" | "CREDIT"; dueDate?: Date; notes?: string; userId: string; items: { productId: string; quantity: number; unitCost: number }[] }) {
//   const [warehouse] = await Promise.all([tx.warehouse.findFirstOrThrow({ where: { id: input.warehouseId, businessId: input.businessId } }),
//     tx.supplier.findFirstOrThrow({ where: { id: input.supplierId, businessId: input.businessId } }), tx.currency.findFirstOrThrow({ where: { businessId: input.businessId, code: input.currency } })]);
//   const ids = [...new Set(input.items.map(i => i.productId))];
//   if ((await tx.product.count({ where: { id: { in: ids }, businessId: input.businessId, children: { none: {} } } })) !== ids.length) throw new Error("Invalid product (a product with variants must be ordered per variant)");
//   const total = input.items.reduce((total, i) => total.add(toDecimal(i.quantity).mul(i.unitCost)), toDecimal(0));
//   const count = await tx.purchaseOrder.count({ where: { businessId: input.businessId } });
//   return tx.purchaseOrder.create({ data: { businessId: input.businessId, number: formatNumber("PO", count + 1), supplierId: input.supplierId, warehouseId: input.warehouseId, branchId: warehouse.branchId, currency: input.currency,
//     paymentType: input.paymentType, dueDate: input.dueDate, notes: input.notes, createdBy: input.userId, total, items: { create: input.items.map(i => ({ productId: i.productId, quantity: i.quantity, unitCost: i.unitCost })) } } });
// }

// /** Additional purchase cost (transport, customs…). Paid now: Dr 1250 Goods in Transit / Cr cash-bank. Capitalised into inventory when goods are received. */
// export async function addExpense(tx: Tx, input: { orderId: string; businessId: string; description: string; amount: number; financialAccountId: string; userId: string }) {
//   const purchaseOrder = await tx.purchaseOrder.findFirstOrThrow({ where: { id: input.orderId, businessId: input.businessId } });
//   if (!["APPROVED", "ORDERED", "PARTIALLY_RECEIVED"].includes(purchaseOrder.status)) throw new Error("Expenses can only be added before the order is fully received");
//   const financialAccount = await tx.financialAccount.findFirstOrThrow({ where: { id: input.financialAccountId, businessId: input.businessId } });
//   if (financialAccount.currency !== purchaseOrder.currency) throw new Error("CURRENCY_MISMATCH: payment account must use " + purchaseOrder.currency);
//   assertCashAccountBranch(financialAccount, purchaseOrder.branchId);
//   const rate = await rateFor(tx, input.businessId, purchaseOrder.currency);
//   await tx.purchaseExpense.create({ data: { orderId: purchaseOrder.id, description: input.description, amount: input.amount, currency: purchaseOrder.currency, financialAccountId: financialAccount.id, createdBy: input.userId } });
//   await tx.purchaseOrder.update({ where: { id: purchaseOrder.id }, data: { extraExpenses: { increment: input.amount } } });
//   await postEntry(tx, { businessId: input.businessId, branchId: purchaseOrder.branchId, description: `PO expense ${purchaseOrder.number}: ${input.description}`, source: "PURCHASE_EXPENSE", sourceId: purchaseOrder.id, createdBy: input.userId,
//     lines: [journalLine(await goodsInTransitAccountId(tx, input.businessId), "debit", input.amount, purchaseOrder.currency, rate), journalLine(financialAccount.chartAccountId, "credit", input.amount, purchaseOrder.currency, rate, financialAccount.id)] });
// }

// /** Supplier payment (partial or full): Dr 2000 Accounts Payable / Cr cash-bank. */
// export async function payPurchaseOrder(tx: Tx, input: { orderId: string; businessId: string; amount: number; financialAccountId: string; reference?: string; userId: string }) {
//   const purchaseOrder = await tx.purchaseOrder.findFirstOrThrow({ where: { id: input.orderId, businessId: input.businessId } });
//   if (!["ORDERED", "PARTIALLY_RECEIVED", "RECEIVED"].includes(purchaseOrder.status)) throw new Error("Order not payable in status " + purchaseOrder.status);
//   if (toDecimal(input.amount).gt(purchaseOrder.total.sub(purchaseOrder.paid))) throw new Error("Payment exceeds remaining balance");
//   const financialAccount = await tx.financialAccount.findFirstOrThrow({ where: { id: input.financialAccountId, businessId: input.businessId } });
//   if (financialAccount.currency !== purchaseOrder.currency) throw new Error("CURRENCY_MISMATCH: payment account must use " + purchaseOrder.currency);
//   assertCashAccountBranch(financialAccount, purchaseOrder.branchId);
//   const rate = await rateFor(tx, input.businessId, purchaseOrder.currency);
//   await tx.purchasePayment.create({ data: { orderId: purchaseOrder.id, amount: input.amount, currency: purchaseOrder.currency, financialAccountId: financialAccount.id, reference: input.reference, createdBy: input.userId } });
//   await tx.purchaseOrder.update({ where: { id: purchaseOrder.id }, data: { paid: { increment: input.amount } } });
//   await postEntry(tx, { businessId: input.businessId, branchId: purchaseOrder.branchId, description: `PO payment ${purchaseOrder.number}`, source: "PURCHASE_PAYMENT", sourceId: purchaseOrder.id, createdBy: input.userId,
//     lines: [journalLine(await accountIdByCode(tx, input.businessId, "2000"), "debit", input.amount, purchaseOrder.currency, rate), journalLine(financialAccount.chartAccountId, "credit", input.amount, purchaseOrder.currency, rate, financialAccount.id)] });
// }

// /** Draft goods receipt: NO stock effect until validated. */
// export async function createReceipt(tx: Tx, input: { orderId: string; businessId: string; userId: string; notes?: string; items: { orderItemId: string; qty: number }[] }) {
//   const purchaseOrder = await tx.purchaseOrder.findFirstOrThrow({ where: { id: input.orderId, businessId: input.businessId }, include: { items: true } });
//   if (!["ORDERED", "PARTIALLY_RECEIVED"].includes(purchaseOrder.status)) throw new Error("Order not receivable in status " + purchaseOrder.status);
//   if (new Set(input.items.map(i => i.orderItemId)).size !== input.items.length || !input.items.length) throw new Error("Invalid receipt lines");
//   const itemById = new Map(purchaseOrder.items.map(i => [i.id, i]));
//   for (const i of input.items) { const orderItem = itemById.get(i.orderItemId); if (!orderItem) throw new Error("Line not in order"); if (toDecimal(i.qty).gt(orderItem.quantity.sub(orderItem.received))) throw new Error("Quantity exceeds remaining for a line"); }
//   const count = await tx.goodsReceipt.count({ where: { businessId: input.businessId } });
//   return tx.goodsReceipt.create({ data: { businessId: input.businessId, number: formatNumber("GR", count + 1), orderId: purchaseOrder.id, notes: input.notes, createdBy: input.userId,
//     items: { create: input.items.map(i => ({ orderItemId: i.orderItemId, productId: itemById.get(i.orderItemId)!.productId, quantity: i.qty, unitCost: itemById.get(i.orderItemId)!.unitCost })) } } });
// }

// /** Validation = the only moment stock increases. WAC includes allocated extra costs. Dr 1200 / Cr 2000 (+ Cr 1250 for allocated extras). */
// export async function validateReceipt(tx: Tx, input: { receiptId: string; businessId: string; userId: string }) {
//   const goodsReceipt = await tx.goodsReceipt.findFirstOrThrow({ where: { id: input.receiptId, businessId: input.businessId }, include: { items: true, order: { include: { items: true } } } });
//   const purchaseOrder = goodsReceipt.order;
//   if (goodsReceipt.status !== "DRAFT") throw new Error("Receipt already validated");
//   if (!["ORDERED", "PARTIALLY_RECEIVED"].includes(purchaseOrder.status)) throw new Error("Order not receivable in status " + purchaseOrder.status);
//   const itemById = new Map(purchaseOrder.items.map(i => [i.id, i]));
//   let value = toDecimal(0);
//   for (const it of goodsReceipt.items) { const orderItem = itemById.get(it.orderItemId)!; if (it.quantity.gt(orderItem.quantity.sub(orderItem.received))) throw new Error("Receipt exceeds ordered quantity"); value = value.add(it.quantity.mul(it.unitCost)); }
//   if (purchaseOrder.paymentType === "CASH" && purchaseOrder.paid.lt(purchaseOrder.receivedValue.add(value))) throw new Error("CASH_PURCHASE: pay the supplier before receiving goods");
//   const rate = await rateFor(tx, input.businessId, purchaseOrder.currency);
//   const alloc = allocateExtra(purchaseOrder.extraExpenses.sub(purchaseOrder.extraAllocated), purchaseOrder.total.sub(purchaseOrder.receivedValue), value);
//   for (const it of goodsReceipt.items) {
//     const lineExtra = value.gt(0) ? alloc.mul(it.quantity.mul(it.unitCost)).div(value) : toDecimal(0);
//     await stockIn(tx, { businessId: input.businessId, warehouseId: purchaseOrder.warehouseId, productId: it.productId, qty: it.quantity.toString(), unitCost: it.unitCost.mul(rate).toString(),
//       extraCost: lineExtra.mul(rate).toString(), origin: "PURCHASE", originId: goodsReceipt.id, userId: input.userId });
//     await tx.goodsReceiptItem.update({ where: { id: it.id }, data: { allocatedExtra: lineExtra.toDecimalPlaces(2) } });
//     await tx.purchaseOrderItem.update({ where: { id: it.orderItemId }, data: { received: { increment: it.quantity } } });
//   }
//   const inventory = await accountIdByCode(tx, input.businessId, "1200");
//   const lines = [journalLine(inventory, "debit", value, purchaseOrder.currency, rate), journalLine(await accountIdByCode(tx, input.businessId, "2000"), "credit", value, purchaseOrder.currency, rate)];
//   if (alloc.gt(0)) lines.push(journalLine(inventory, "debit", alloc, purchaseOrder.currency, rate), journalLine(await goodsInTransitAccountId(tx, input.businessId), "credit", alloc, purchaseOrder.currency, rate));
//   await postEntry(tx, { businessId: input.businessId, branchId: purchaseOrder.branchId, description: `Goods receipt ${goodsReceipt.number} (${purchaseOrder.number})`, source: "GOODS_RECEIPT", sourceId: goodsReceipt.id, createdBy: input.userId, lines });
//   const all = await tx.purchaseOrderItem.findMany({ where: { orderId: purchaseOrder.id } });
//   await tx.purchaseOrder.update({ where: { id: purchaseOrder.id }, data: { receivedValue: { increment: value }, extraAllocated: { increment: alloc }, status: all.every(i => i.received.gte(i.quantity)) ? "RECEIVED" : "PARTIALLY_RECEIVED" } });
//   await tx.goodsReceipt.update({ where: { id: goodsReceipt.id }, data: { status: "VALIDATED", receivedBy: input.userId, validatedAt: new Date() } });
//   await tx.notification.create({ data: { businessId: input.businessId, type: "NEW_PURCHASE", message: `${goodsReceipt.number} validated for ${purchaseOrder.number}` } });
//   return { value, alloc };
// }
