// import { Prisma } from "../generated/prisma/client";
// type Tx = Prisma.TransactionClient;
// export type Row = { accountId: string; code: string; name: string; type: string; currency: string; debit: number; credit: number };
// export type Table = { head: string[]; rows: { cells: (string | number)[]; bold?: boolean }[] };
// const toNumber = (value: unknown) => Number(value ?? 0);
// const nearlyEqual = (left: number, right: number) => Math.abs(left - right) < 0.005;

// /** HOME mode sums converted (primary-currency) amounts; SPLIT keeps original amounts per currency. */
// export async function ledgerRows(db: Tx, params: { businessId: string; from?: Date; to?: Date; branchId?: string; mode: "HOME" | "SPLIT" }): Promise<Row[]> {
//   const date = { ...(params.from ? { gte: params.from } : {}), ...(params.to ? { lte: params.to } : {}) };
//   const groups = await db.journalEntryLine.groupBy({ by: ["accountId", "currency"],
//     where: { entry: { businessId: params.businessId, ...(params.branchId ? { branchId: params.branchId } : {}), ...(Object.keys(date).length ? { date } : {}) } },
//     _sum: { debit: true, credit: true, convertedDebit: true, convertedCredit: true } });
//   const accts = new Map((await db.chartOfAccount.findMany({ where: { businessId: params.businessId } })).map(account => [account.id, account]));
//   const out = new Map<string, Row>();
//   for (const group of groups) {
//     const account = accts.get(group.accountId); if (!account) continue;
//     const currency = params.mode === "SPLIT" ? group.currency : "", rowKey = account.id + "|" + currency;
//     const row = out.get(rowKey) ?? { accountId: account.id, code: account.code, name: account.name, type: account.type, currency: currency, debit: 0, credit: 0 };
//     row.debit += toNumber(params.mode === "SPLIT" ? group._sum.debit : group._sum.convertedDebit); row.credit += toNumber(params.mode === "SPLIT" ? group._sum.credit : group._sum.convertedCredit);
//     out.set(rowKey, row);
//   }
//   return [...out.values()].sort((left, right) => left.code.localeCompare(right.code));
// }
// /** Gwoupe liy rapò yo pa deviz. */
// export const byCurrency = (rows: Row[]) => { const rowsByCurrency = new Map<string, Row[]>(); for (const row of rows) rowsByCurrency.set(row.currency, [...(rowsByCurrency.get(row.currency) ?? []), row]); return rowsByCurrency; };

// /** Balans verifikasyon: total debi = total kredi. */
// export function trialBalance(rows: Row[]): Table & { balanced: boolean } {
//   const totalDebit = rows.reduce((total, row) => total + row.debit, 0), totalCredit = rows.reduce((total, row) => total + row.credit, 0);
//   return { head: ["r_code", "r_account", "r_type", "r_debit", "r_credit", "r_balance"], balanced: nearlyEqual(totalDebit, totalCredit),
//     rows: [...rows.map(row => ({ cells: [row.code, row.name, row.type, row.debit, row.credit, row.debit - row.credit] })), { bold: true, cells: ["", "r_total", "", totalDebit, totalCredit, totalDebit - totalCredit] }] };
// }
// const buildSection = (title: string, totalKey: string, rows: Row[], sign: 1 | -1) => {
//   const lines = rows.map(row => ({ r: row, v: sign * (row.debit - row.credit) })).filter(entry => !nearlyEqual(entry.v, 0));
//   const total = lines.reduce((total, line) => total + line.v, 0);
//   return { total, rows: [{ bold: true, cells: ["", title, ""] as (string | number)[] }, ...lines.map(line => ({ cells: [line.r.code, line.r.name, line.v] as (string | number)[] })), { bold: true, cells: ["", totalKey, total] as (string | number)[] }] };
// };
// /** Kont rezilta (P&L): revni − depans = rezilta nèt. */
// export function incomeStatement(rows: Row[]): Table & { net: number } {
//   const rev = buildSection("r_revenue", "r_total_revenue", rows.filter(row => row.type === "REVENUE"), -1), exp = buildSection("r_expenses", "r_total_expenses", rows.filter(row => row.type === "EXPENSE"), 1);
//   const net = rev.total - exp.total;
//   return { head: ["r_code", "r_line", "r_amount"], net, rows: [...rev.rows, ...exp.rows, { bold: true, cells: ["", "r_net_profit", net] }] };
// }
// /** Bilan: aktif = pasif + kapital pwòp. */
// export function balanceSheet(rows: Row[]): Table & { balanced: boolean } {
//   const assets = buildSection("r_assets", "r_total_assets", rows.filter(row => row.type === "ASSET"), 1), liabilities = buildSection("r_liabilities", "r_total_liabilities", rows.filter(row => row.type === "LIABILITY"), -1), equity = buildSection("r_equity", "r_total_equity", rows.filter(row => row.type === "EQUITY"), -1);
//   const earn = incomeStatement(rows).net, right = liabilities.total + equity.total + earn;
//   return { head: ["r_code", "r_line", "r_amount"], balanced: nearlyEqual(assets.total, right),
//     rows: [...assets.rows, ...liabilities.rows, ...equity.rows, { cells: ["", "r_period_result", earn] }, { bold: true, cells: ["", "r_total_le", right] }] };
// }
