// import { Prisma } from "../generated/prisma/client";
// import { postEntry } from "./accounting";
// import { stockOut, reserve } from "./inventory";
// import { computeTax, type TaxSettings } from "./tax";
// import { notify } from "./notify";
// import { assertCashAccountBranch } from "./cashaccess";
// const toDecimal = (value: Prisma.Decimal | number | string) => new Prisma.Decimal(value);

// type Item = { kind: "PRODUCT" | "SERVICE"; productId?: string; serviceId?: string; description?: string; qty: number; unitPrice: number; discount?: number; taxable?: boolean;
//   materials?: { productId: string; qty: number }[] };

// /** Combined order (products + services). Reserves service materials, deducts product stock, books revenue, sales tax and COGS:
//  *  Dr 1100 total / Cr 4000 products / Cr 4100 services / Dr 4000 order discount / Cr 2300 sales tax payable. */
// export async function createOrder(tx: Prisma.TransactionClient, input: { businessId: string; branchId: string; warehouseId: string; cashierId: string; customerId?: string; currency: string; items: Item[]; discount?: number; tax?: TaxSettings }) {
//   const count = await tx.order.count({ where: { businessId: input.businessId } });
//   const lines = input.items.map(i => ({ ...i, total: toDecimal(i.qty).mul(i.unitPrice).sub(i.discount ?? 0) }));
//   const taxResult = computeTax(lines.map(line => ({ total: Number(line.total), taxable: line.taxable !== false })), input.discount ?? 0, input.tax ?? { enabled: false, rate: 0, name: "" });
//   const subtotal = lines.reduce((total, line) => total.add(line.total), toDecimal(0)), discount = toDecimal(input.discount ?? 0), tax = toDecimal(taxResult.tax), total = subtotal.sub(discount).add(tax);
//   if (total.lt(0)) throw new Error("Discount exceeds subtotal");
//   const order = await tx.order.create({ data: { businessId: input.businessId, branchId: input.branchId, number: `ORD-${String(count + 1).padStart(6, "0")}`, customerId: input.customerId, cashierId: input.cashierId, subtotal, discount, tax, total, currency: input.currency } });
//   const accountIdByCode = async (code: string) => (await tx.chartOfAccount.findUniqueOrThrow({ where: { businessId_code: { businessId: input.businessId, code } } })).id;
//   let cogs = toDecimal(0), prodRev = toDecimal(0), svcRev = toDecimal(0);
//   for (const [index, line] of lines.entries()) {
//     const orderItem = await tx.orderItem.create({ data: { orderId: order.id, kind: line.kind, productId: line.productId, serviceId: line.serviceId, description: line.description, quantity: line.qty, unitPrice: line.unitPrice, discount: line.discount ?? 0, total: line.total, tax: taxResult.perLine[index], serviceStatus: line.kind === "SERVICE" ? "PENDING" : null } });
//     if (line.kind === "PRODUCT") { cogs = cogs.add(await stockOut(tx, { businessId: input.businessId, warehouseId: input.warehouseId, productId: line.productId!, qty: line.qty, origin: "SALE", originId: order.id, userId: input.cashierId })); prodRev = prodRev.add(line.total); }
//     else {
//       svcRev = svcRev.add(line.total);
//       for (const material of line.materials ?? []) {
//         await reserve(tx, { businessId: input.businessId, warehouseId: input.warehouseId, productId: material.productId, qty: material.qty, originId: orderItem.id });
//         await tx.serviceMaterialUsage.create({ data: { orderItemId: orderItem.id, productId: material.productId, plannedQty: material.qty } });
//       }
//     }
//   }
//   const entry: any[] = [{ accountId: await accountIdByCode("1100"), debit: total.toString(), currency: input.currency }];
//   if (prodRev.gt(0)) entry.push({ accountId: await accountIdByCode("4000"), credit: prodRev.toString(), currency: input.currency });
//   if (svcRev.gt(0)) entry.push({ accountId: await accountIdByCode("4100"), credit: svcRev.toString(), currency: input.currency });
//   if (discount.gt(0)) entry.push({ accountId: await accountIdByCode("4000"), debit: discount.toString(), currency: input.currency });
//   if (tax.gt(0)) entry.push({ accountId: (await tx.chartOfAccount.upsert({ where: { businessId_code: { businessId: input.businessId, code: "2300" } }, update: {}, create: { businessId: input.businessId, code: "2300", name: "Sales Tax Payable", type: "LIABILITY" } })).id, credit: tax.toString(), currency: input.currency });
//   if (prodRev.add(svcRev).gt(0)) await postEntry(tx, { businessId: input.businessId, branchId: input.branchId, description: `Order ${order.number}`, source: "ORDER", sourceId: order.id, createdBy: input.cashierId, lines: entry.filter(line => Number(line.debit ?? line.credit) !== 0) });
//   if (cogs.gt(0)) await postEntry(tx, { businessId: input.businessId, branchId: input.branchId, description: `COGS ${order.number}`, source: "COGS", sourceId: order.id, createdBy: input.cashierId, lines: [{ accountId: await accountIdByCode("5000"), debit: cogs.toString(), currency: input.currency }, { accountId: await accountIdByCode("1200"), credit: cogs.toString(), currency: input.currency }] });
//   return order;
// }

// /** Partial payments: each payment stored separately; Dr Cash/Bank account, Cr Receivable. */
// export async function addPayment(tx: Prisma.TransactionClient, input: { orderId: string; amount: number; financialAccountId: string; userId: string; reference?: string }) {
//   const order = await tx.order.findUniqueOrThrow({ where: { id: input.orderId } });
//   const remaining = order.total.sub(order.paid);
//   if (toDecimal(input.amount).gt(remaining) || toDecimal(input.amount).lte(0)) throw new Error("INVALID_PAYMENT_AMOUNT");
//   const financialAccount = await tx.financialAccount.findUniqueOrThrow({ where: { id: input.financialAccountId } });
//   if (financialAccount.businessId !== order.businessId) throw new Error("FORBIDDEN");
//   assertCashAccountBranch(financialAccount, order.branchId);
//   if (financialAccount.currency !== order.currency) throw new Error("CURRENCY_MISMATCH: add exchange-rate conversion");
//   await tx.payment.create({ data: { orderId: order.id, amount: input.amount, currency: order.currency, financialAccountId: financialAccount.id, reference: input.reference, recordedBy: input.userId } });
//   const chartOfAccount = await tx.chartOfAccount.findUniqueOrThrow({ where: { businessId_code: { businessId: order.businessId, code: "1100" } } });
//   await postEntry(tx, { businessId: order.businessId, branchId: order.branchId, description: `Payment ${order.number}`, source: "PAYMENT", sourceId: order.id, createdBy: input.userId,
//     lines: [{ accountId: financialAccount.chartAccountId, debit: input.amount, currency: order.currency, financialAccountId: financialAccount.id }, { accountId: chartOfAccount.id, credit: input.amount, currency: order.currency }] });
//   const paid = order.paid.add(input.amount);
//   await notify(tx, { businessId: order.businessId, type: "CUSTOMER_PAYMENT", message: `Payment ${toDecimal(input.amount).toFixed(2)} ${order.currency} on ${order.number}${paid.gte(order.total) ? " (paid in full)" : ""}` });
//   return tx.order.update({ where: { id: order.id }, data: { paid, paymentStatus: paid.gte(order.total) ? "PAID" : "PARTIALLY_PAID" } });
// }
