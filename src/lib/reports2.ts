// import type { Tx } from "./ledger";
// import type { Table } from "./reports";
// export type ReportSection = { currency: string; note?: string; table: Table };
// /** Kle mwa (YYYY-MM) yon dat. */
// export const monthKey = (date: Date) => date.toISOString().slice(0, 7);
// /** rows × columns matrix with totals; row/column labels may be i18n keys. */
// export function pivot(items: { row: string; col: string; amount: number }[], rowHead: string): Table {
//   const cols = [...new Set(items.map(i => i.col))].sort(), rows = [...new Set(items.map(i => i.row))].sort();
//   const cell = (rowKey: string, columnKey: string) => items.filter(i => i.row === rowKey && i.col === columnKey).reduce((total, i) => total + i.amount, 0);
//   const body = rows.map(rowKey => ({ cells: [rowKey, ...cols.map(column => cell(rowKey, column)), cols.reduce((total, column) => total + cell(rowKey, column), 0)] as (string | number)[] }));
//   const totalValue = cols.map(column => rows.reduce((total, rowKey) => total + cell(rowKey, column), 0));
//   return { head: [rowHead, ...cols, "r_total"], rows: [...body, { bold: true, cells: ["r_total", ...totalValue, totalValue.reduce((total, item) => total + item, 0)] }] };
// }
// const range = (from?: Date, to?: Date) => ({ ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) });

// /** Rapò depans pa kategori ak pa mwa. */
// export async function expenseReport(db: Tx, params: { businessId: string; from?: Date; to?: Date; branchId?: string }): Promise<ReportSection[]> {
//   const primary = (await db.business.findUniqueOrThrow({ where: { id: params.businessId } })).primaryCurrency, dateRange = range(params.from, params.to);
//   const expenses = await db.expense.findMany({ where: { businessId: params.businessId, status: "POSTED", ...(params.branchId ? { branchId: params.branchId } : {}), ...(Object.keys(dateRange).length ? { date: dateRange } : {}) } });
//   const lines = await db.journalEntryLine.findMany({ where: { entryId: { in: expenses.map(expense => expense.journalEntryId).filter(Boolean) as string[] }, account: { code: "5100" } }, select: { entryId: true, convertedDebit: true, convertedCredit: true } });
//   const conv = new Map(lines.map(line => [line.entryId, Number(line.convertedDebit) - Number(line.convertedCredit)]));
//   const amountValue = (expense: (typeof expenses)[number]) => conv.get(expense.journalEntryId ?? "") ?? Number(expense.amount);
//   const cat = new Map<string, { n: number; t: number }>(), totalsByMonth = new Map<string, number>();
//   for (const expense of expenses) { const categoryTotals = cat.get(expense.category) ?? { n: 0, t: 0 }; categoryTotals.n++; categoryTotals.t += amountValue(expense); cat.set(expense.category, categoryTotals); totalsByMonth.set(monthKey(expense.date), (totalsByMonth.get(monthKey(expense.date)) ?? 0) + amountValue(expense)); }
//   const total = [...cat.values()].reduce((total, item) => total + item.t, 0);
//   return [{ currency: primary, table: { head: ["r_category", "r_count", "r_amount"], rows: [...[...cat].sort((left, right) => right[1].t - left[1].t).map(([category, totals]) => ({ cells: [category, totals.n, totals.t] as (string | number)[] })), { bold: true, cells: ["r_total", expenses.length, total] }] } },
//     { currency: primary, note: "r_by_month", table: { head: ["r_month", "r_amount"], rows: [...totalsByMonth].sort().map(([month, amount]) => ({ cells: [month, amount] as (string | number)[] })) } }];
// }
// /** Rapò revni pa filyal, pa mwa ak pi bon atik vann. */
// export async function revenueReport(db: Tx, params: { businessId: string; from?: Date; to?: Date; branchId?: string }): Promise<ReportSection[]> {
//   const primary = (await db.business.findUniqueOrThrow({ where: { id: params.businessId } })).primaryCurrency, dateRange = range(params.from, params.to);
//   const [lines, branches] = await Promise.all([db.journalEntryLine.findMany({ where: { account: { type: "REVENUE" }, entry: { businessId: params.businessId, ...(params.branchId ? { branchId: params.branchId } : {}), ...(Object.keys(dateRange).length ? { date: dateRange } : {}) } },
//     select: { convertedDebit: true, convertedCredit: true, account: { select: { code: true, name: true } }, entry: { select: { branchId: true } } } }), db.branch.findMany({ where: { businessId: params.businessId } })]);
//   const branchNameById = new Map(branches.map(branch => [branch.id, branch.name]));
//   const matrix = pivot(lines.map(line => ({ row: `${line.account.code} ${line.account.name}`, col: branchNameById.get(line.entry.branchId ?? "") ?? "r_no_branch", amount: Number(line.convertedCredit) - Number(line.convertedDebit) })), "r_account");
//   const orderWhere = { businessId: params.businessId, status: { not: "CANCELLED" }, ...(params.branchId ? { branchId: params.branchId } : {}), ...(Object.keys(dateRange).length ? { createdAt: dateRange } : {}) };
//   const items = await db.orderItem.findMany({ where: { order: orderWhere }, select: { description: true, quantity: true, total: true } });
//   const by = new Map<string, { q: number; t: number }>(); for (const i of items) { const itemKey = i.description ?? "–", itemTotals = by.get(itemKey) ?? { q: 0, t: 0 }; itemTotals.q += Number(i.quantity); itemTotals.t += Number(i.total); by.set(itemKey, itemTotals); }
//   const cust = await db.order.groupBy({ by: ["customerId"], where: orderWhere, _sum: { total: true }, _count: { _all: true } });
//   const cn = new Map((await db.customer.findMany({ where: { id: { in: cust.map(group => group.customerId).filter(Boolean) as string[] } } })).map(customer => [customer.id, customer.name]));
//   return [{ currency: primary, note: "r_sales_by_branch", table: matrix },
//     { currency: primary, note: "r_top_items", table: { head: ["r_item", "r_qty", "r_amount"], rows: [...by].sort((left, right) => right[1].t - left[1].t).slice(0, 10).map(([itemKey, totals]) => ({ cells: [itemKey, totals.q, totals.t] as (string | number)[] })) } },
//     { currency: primary, note: "r_top_customers", table: { head: ["r_customer", "r_count", "r_amount"], rows: cust.sort((left, right) => Number(right._sum.total ?? 0) - Number(left._sum.total ?? 0)).slice(0, 10).map(group => ({ cells: [cn.get(group.customerId ?? "") ?? "–", group._count._all, Number(group._sum.total ?? 0)] as (string | number)[] })) } }];
// }
