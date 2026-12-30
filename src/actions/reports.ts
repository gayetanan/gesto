// "use server";
// import { AppError } from "@/lib/app-error";
// import { z } from "zod";
// import { db } from "@/lib/db";
// import { getRequestContext } from "@/lib/context";
// import { safe } from "@/lib/safe";
// import { ledgerRows, byCurrency, trialBalance, incomeStatement, balanceSheet, type Table } from "@/lib/reports";
// import { cashFlowTables } from "@/lib/cashflow";
// import { expenseReport, revenueReport } from "@/lib/reports2";
// import { agingTables, payables, receivables, assetRegister } from "@/lib/subledgers";

// /** Done debaz paj rapò yo: filyal ak kont itilizatè a ka chwazi. */
// export async function reportMeta() {
//   const context = await getRequestContext("reports:read");
//   const [branches, accounts] = await Promise.all([db.branch.findMany({ where: { businessId: context.businessId, ...(context.member.branchId ? { id: context.member.branchId } : {}) } }),
//     db.chartOfAccount.findMany({ where: { businessId: context.businessId }, orderBy: { code: "asc" } })]);
//   return { primary: context.business.primaryCurrency, lockedBranch: context.member.branchId, canExport: context.perms.has("reports:export"),
//     branches: branches.map(branch => ({ id: branch.id, name: branch.name })), accounts: accounts.map(account => ({ id: account.id, name: `${account.code} – ${account.name}` })) };
// }

// const reportSchema = z.object({ type: z.enum(["TB", "IS", "BS", "GL", "CF", "AP", "AR", "AS", "EX", "RV"]), from: z.string().optional(), to: z.string().optional(), branchId: z.string().optional(), mode: z.enum(["HOME", "SPLIT"]).default("HOME"), accountId: z.string().optional() });
// export type Section = { currency: string; note?: string; table: Table };
// /** Kalkile yon rapò (P&L, bilan, balans, flux trezori, aging…) dapre filtè yo. */
// export async function runReport(input: unknown) {
//   return safe(async (): Promise<{ title: string; sections: Section[] }> => {
//     const context = await getRequestContext("reports:read"); const data = reportSchema.parse(input);
//     const branchId = context.member.branchId ?? (data.branchId || undefined); // branch managers are locked to their branch
//     const from = data.from ? new Date(data.from + "T00:00:00.000Z") : undefined, to = data.to ? new Date(data.to + "T23:59:59.999Z") : undefined;
//     const label = (currency: string) => currency || context.business.primaryCurrency;
//     if (data.type === "CF") { const tables = await cashFlowTables(db, { businessId: context.businessId, from, to, branchId, mode: data.mode }); return { title: "r_title_cf", sections: tables.map(table => ({ currency: label(table.currency), note: table.balanced ? "r_balanced" : "r_unbalanced", table: { head: table.head, rows: table.rows } })) }; }
//     if (data.type === "AP" || data.type === "AR") { const items = await (data.type === "AP" ? payables : receivables)(db, context.businessId, branchId); return { title: data.type === "AP" ? "r_title_ap" : "r_title_ar", sections: agingTables(items) }; }
//     if (data.type === "EX" || data.type === "RV") return { title: data.type === "EX" ? "r_title_ex" : "r_title_rv", sections: await (data.type === "EX" ? expenseReport : revenueReport)(db, { businessId: context.businessId, from, to, branchId }) };
//     if (data.type === "AS") return { title: "r_title_as", sections: [{ currency: context.business.primaryCurrency, table: await assetRegister(db, context.businessId) }] };
//     if (data.type === "GL") {
//       if (!data.accountId) throw new AppError("Chwazi yon kont");
//       const chartOfAccount = await db.chartOfAccount.findFirstOrThrow({ where: { id: data.accountId, businessId: context.businessId } });
//       const entryWhere = { businessId: context.businessId, ...(branchId ? { branchId } : {}) };
//       const opening = from ? await db.journalEntryLine.aggregate({ where: { accountId: chartOfAccount.id, entry: { ...entryWhere, date: { lt: from } } }, _sum: { convertedDebit: true, convertedCredit: true } }) : null;
//       let openingBalance = opening ? Number(opening._sum.convertedDebit ?? 0) - Number(opening._sum.convertedCredit ?? 0) : 0;
//       const lines = await db.journalEntryLine.findMany({ where: { accountId: chartOfAccount.id, entry: { ...entryWhere, date: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } }, include: { entry: true }, orderBy: [{ entry: { date: "asc" } }, { id: "asc" }], take: 500 });
//       const rows: Table["rows"] = [{ bold: true, cells: ["", "", "r_opening", "", "", openingBalance] }];
//       for (const line of lines) { openingBalance += Number(line.convertedDebit) - Number(line.convertedCredit); rows.push({ cells: [line.entry.date.toISOString().slice(0, 10), line.entry.number, line.entry.description, Number(line.convertedDebit), Number(line.convertedCredit), openingBalance] }); }
//       return { title: `r_title_gl|${chartOfAccount.code} ${chartOfAccount.name}`, sections: [{ currency: context.business.primaryCurrency, note: lines.length === 500 ? "r_first500" : undefined, table: { head: ["r_date", "r_entry", "r_description", "r_debit", "r_credit", "r_balance"], rows } }] };
//     }
//     const mode = data.type === "BS" ? data.mode : data.mode;
//     const rows = await ledgerRows(db, { businessId: context.businessId, from: data.type === "BS" ? undefined : from, to, branchId, mode });
//     const groups = mode === "SPLIT" ? [...byCurrency(rows)] : [["", rows] as [string, typeof rows]];
//     const build = (rowsOfCurrency: typeof rows) => data.type === "TB" ? trialBalance(rowsOfCurrency) : data.type === "IS" ? incomeStatement(rowsOfCurrency) : balanceSheet(rowsOfCurrency);
//     return { title: { TB: "r_title_tb", IS: "r_title_is", BS: "r_title_bs" }[data.type],
//       sections: groups.map(([currency, currencyRows]) => { const table = build(currencyRows); return { currency: label(currency), note: "balanced" in table ? (table.balanced ? "r_balanced" : "r_unbalanced") : undefined, table: { head: table.head, rows: table.rows } }; }) };
//   });
// }
