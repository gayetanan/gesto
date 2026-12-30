// import type { Tx } from "./ledger";
// import type { Table } from "./reports";
// /** Mete yon kantite jou reta nan tranch aging (0, 1-30, 31-60, 61-90, 90+). */
// export const bucket = (days: number) => (days <= 0 ? 0 : days <= 30 ? 1 : days <= 60 ? 2 : days <= 90 ? 3 : 4);
// export type Item = { party: string; ref: string; currency: string; balance: number; due: Date | null };

// /** One aging table per currency (current / 1-30 / 31-60 / 61-90 / 90+ days past due date). */
// export function agingTables(items: Item[], now = new Date()) {
//   const by = new Map<string, Item[]>(); for (const i of items) by.set(i.currency, [...(by.get(i.currency) ?? []), i]);
//   return [...by].map(([currency, list]) => {
//     const total = [0, 0, 0, 0, 0, 0], rows: Table["rows"] = [];
//     for (const i of list.sort((left, right) => left.party.localeCompare(right.party))) {
//       const daysLate = i.due ? Math.floor((now.getTime() - i.due.getTime()) / 86400000) : 0, bucketIndex = bucket(daysLate), cells = [0, 0, 0, 0, 0]; cells[bucketIndex] = i.balance;
//       rows.push({ cells: [i.party, i.ref, i.balance, ...cells] }); total[0] += i.balance; cells.forEach((cell, index) => (total[index + 1] += cell));
//     }
//     rows.push({ bold: true, cells: ["r_total", "", ...total] });
//     return { currency, table: { head: ["r_party", "r_ref", "r_balance", "r_current", "r_d1_30", "r_d31_60", "r_d61_90", "r_d90"], rows } as Table };
//   });
// }
// /** Lis sa antrepriz la dwe (PO pa peye + dèt PAYABLE). */
// export async function payables(db: Tx, businessId: string, branchId?: string): Promise<Item[]> {
//   const [pos, debts] = await Promise.all([db.purchaseOrder.findMany({ where: { businessId, status: { not: "CANCELLED" }, ...(branchId ? { branchId } : {}) }, include: { supplier: true } }),
//     db.debt.findMany({ where: { businessId, kind: "PAYABLE", status: { notIn: ["PAID", "CANCELLED"] } } })]);
//   return [...pos.map(purchaseOrder => ({ party: purchaseOrder.supplier.name, ref: purchaseOrder.number, currency: purchaseOrder.currency, balance: Number(purchaseOrder.receivedValue) - Number(purchaseOrder.paid), due: purchaseOrder.dueDate })).filter(item => Math.abs(item.balance) > 0.004),
//     ...debts.map(debt => ({ party: debt.partyName, ref: "DEBT", currency: debt.currency, balance: Number(debt.amount) - Number(debt.paid), due: debt.dueDate }))];
// }
// /** Lis sa yo dwe antrepriz la (kòmand pa peye + dèt RECEIVABLE). */
// export async function receivables(db: Tx, businessId: string, branchId?: string): Promise<Item[]> {
//   const [orders, debts] = await Promise.all([db.order.findMany({ where: { businessId, status: { not: "CANCELLED" }, ...(branchId ? { branchId } : {}) }, include: { customer: true } }),
//     db.debt.findMany({ where: { businessId, kind: "RECEIVABLE", status: { notIn: ["PAID", "CANCELLED"] } } })]);
//   return [...orders.map(order => ({ party: order.customer?.name ?? "–", ref: order.number, currency: order.currency, balance: Number(order.total) - Number(order.paid), due: order.createdAt })).filter(item => item.balance > 0.004),
//     ...debts.map(debt => ({ party: debt.partyName, ref: "DEBT", currency: debt.currency, balance: Number(debt.amount) - Number(debt.paid), due: debt.dueDate }))];
// }
// /** Rejis byen yo ak amòtisman ak valè nèt. */
// export async function assetRegister(db: Tx, businessId: string): Promise<Table> {
//   const assets = await db.asset.findMany({ where: { businessId }, orderBy: { acquiredAt: "asc" } });
//   const rows: Table["rows"] = assets.map(customer => ({ cells: [customer.name, customer.acquiredAt.toISOString().slice(0, 10), Number(customer.cost), Number(customer.cost) - Number(customer.bookValue), Number(customer.bookValue)] }));
//   rows.push({ bold: true, cells: ["r_total", "", assets.reduce((total, item) => total + Number(item.cost), 0), assets.reduce((total, item) => total + Number(item.cost) - Number(item.bookValue), 0), assets.reduce((total, item) => total + Number(item.bookValue), 0)] });
//   return { head: ["r_asset", "r_acquired", "r_cost", "r_accum", "r_bookvalue"], rows };
// }
