// import type { Tx } from "./ledger";
// import type { Table } from "./reports";
// export type CFClass = "OPERATING" | "INVESTING" | "FINANCING";
// const CASH_FLOW_CLASS: Record<string, CFClass> = { ASSET: "INVESTING", CAPITAL: "FINANCING", DEBT_CREATE: "FINANCING", DEBT_PAYMENT: "FINANCING" }; // everything else touching cash = operating
// /** Klase yon antre kontab nan aktivite flux trezori (operasyon, envestisman, finansman). */
// export const classify = (source?: string | null): CFClass => CASH_FLOW_CLASS[source ?? ""] ?? "OPERATING";
// const nearlyEqual = (left: number, right: number) => Math.abs(left - right) < 0.005;

// /** Direct-method cash flow: items = cash movements (debit − credit on cash/bank lines) with the source of their journal entry. */
// export function buildCashFlow(items: { source: string; amount: number }[], opening: number, closingCheck?: number): Table & { balanced: boolean } {
//   const rows: Table["rows"] = []; let net = 0;
//   for (const activityClass of ["OPERATING", "INVESTING", "FINANCING"] as CFClass[]) {
//     const by = new Map<string, number>();
//     for (const i of items) if (classify(i.source) === activityClass) by.set(i.source, (by.get(i.source) ?? 0) + i.amount);
//     const lines = [...by].filter(([, amount]) => !nearlyEqual(amount, 0)), total = lines.reduce((total, [, amount]) => total + amount, 0); net += total;
//     rows.push({ bold: true, cells: [`r_cf_${activityClass.toLowerCase()}`, ""] }, ...lines.map(([key, amount]) => ({ cells: [`r_cf_src_${key}`, amount] })), { bold: true, cells: [`r_cf_total_${activityClass.toLowerCase()}`, total] });
//   }
//   rows.push({ bold: true, cells: ["r_cf_net", net] }, { cells: ["r_cf_opening", opening] }, { bold: true, cells: ["r_cf_closing", opening + net] });
//   return { head: ["r_line", "r_amount"], rows, balanced: closingCheck === undefined ? true : nearlyEqual(opening + net, closingCheck) };
// }

// /** Konstwi tablo flux trezori (metòd dirèk) pa kont, ak verifikasyon balans. */
// export async function cashFlowTables(db: Tx, params: { businessId: string; from?: Date; to?: Date; branchId?: string; mode: "HOME" | "SPLIT" }) {
//   const entryWhere = { businessId: params.businessId, ...(params.branchId ? { branchId: params.branchId } : {}) };
//   const range = { ...(params.from ? { gte: params.from } : {}), ...(params.to ? { lte: params.to } : {}) };
//   const lines = await db.journalEntryLine.findMany({ where: { financialAccountId: { not: null }, entry: { ...entryWhere, ...(Object.keys(range).length ? { date: range } : {}) } },
//     select: { debit: true, credit: true, convertedDebit: true, convertedCredit: true, currency: true, entry: { select: { source: true, sourceId: true } } } });
//   const revIds = [...new Set(lines.filter(line => line.entry.source === "REVERSAL" && line.entry.sourceId).map(line => line.entry.sourceId as string))];
//   const orig = new Map((await db.journalEntry.findMany({ where: { id: { in: revIds } }, select: { id: true, source: true } })).map(entry => [entry.id, entry.source ?? ""]));
//   const sum = async (cond: object) => { const openingGroups = await db.journalEntryLine.groupBy({ by: ["currency"], where: { financialAccountId: { not: null }, entry: { ...entryWhere, ...cond } }, _sum: { debit: true, credit: true, convertedDebit: true, convertedCredit: true } });
//     const openingByCurrency = new Map<string, number>(); for (const group of openingGroups) { const currencyKey = params.mode === "SPLIT" ? group.currency : ""; openingByCurrency.set(currencyKey, (openingByCurrency.get(currencyKey) ?? 0) + Number((params.mode === "SPLIT" ? group._sum.debit : group._sum.convertedDebit) ?? 0) - Number((params.mode === "SPLIT" ? group._sum.credit : group._sum.convertedCredit) ?? 0)); } return openingByCurrency; };
//   const opening = params.from ? await sum({ date: { lt: params.from } }) : new Map<string, number>();
//   const closing = await sum(params.to ? { date: { lte: params.to } } : {});
//   const groups = new Map<string, { source: string; amount: number }[]>();
//   for (const line of lines) { const currencyKey = params.mode === "SPLIT" ? line.currency : "", src = line.entry.source === "REVERSAL" ? orig.get(line.entry.sourceId ?? "") ?? "REVERSAL" : line.entry.source ?? "OTHER";
//     const amount = params.mode === "SPLIT" ? Number(line.debit) - Number(line.credit) : Number(line.convertedDebit) - Number(line.convertedCredit);
//     groups.set(currencyKey, [...(groups.get(currencyKey) ?? []), { source: src, amount: amount }]); }
//   for (const currencyKey of new Set([...opening.keys(), ...closing.keys()])) if (!groups.has(currencyKey)) groups.set(currencyKey, []);
//   return [...groups].map(([currency, items]) => ({ currency: currency, ...buildCashFlow(items, opening.get(currency) ?? 0, closing.get(currency) ?? 0) }));
// }
