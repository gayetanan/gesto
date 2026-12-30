// "use server";
// import { z } from "zod";
// import { revalidatePath } from "next/cache";
// import { db } from "@/lib/db";
// import { getRequestContext } from "@/lib/context";
// import { safe } from "@/lib/safe";
// import { audit } from "@/lib/audit";
// import { TaxPayment, remitTaxEntry } from "@/lib/taxremit";
// import { parseTaxSettings } from "@/lib/tax";
// import { getPolicy, dryRun, requestApproval } from "@/lib/approvals";
// import { needsApproval } from "@/lib/approvalpolicy";
// import { cashAccountScope, assertMemberCashAccounts } from "@/lib/cashaccess";

// /** Sales tax ledger (account 2300): collected and returned per month, remittances, balance still owed. */
// export async function taxData() {
//   const context = await getRequestContext("accounting:read"), businessId = context.businessId;
//   const chartOfAccount = await db.chartOfAccount.findUnique({ where: { businessId_code: { businessId: businessId, code: "2300" } } });
//   const [settings, lines, financialAccounts] = await Promise.all([db.businessSetting.findUnique({ where: { businessId_key: { businessId: businessId, key: "tax" } } }),
//     chartOfAccount ? db.journalEntryLine.findMany({ where: { accountId: chartOfAccount.id, entry: { businessId: businessId } }, select: { convertedDebit: true, convertedCredit: true, entry: { select: { id: true, date: true, source: true, number: true, description: true, createdBy: true } } }, orderBy: { entry: { date: "desc" } } }) : [],
//     db.financialAccount.findMany({ where: { businessId: businessId, active: true, currency: context.business.primaryCurrency, ...cashAccountScope(context.member.branchId) }, orderBy: { name: "asc" } })]);
//   const months = new Map<string, { collected: number; returned: number; remitted: number }>();
//   for (const line of lines) { const month = line.entry.date.toISOString().slice(0, 7), monthTotals = months.get(month) ?? { collected: 0, returned: 0, remitted: 0 }, credit = Number(line.convertedCredit), debit = Number(line.convertedDebit);
//     if (line.entry.source === "TAX_REMITTANCE") monthTotals.remitted += debit - credit; else { monthTotals.collected += credit; monthTotals.returned += debit; } months.set(month, monthTotals); }
//   const balance = lines.reduce((total, line) => total + Number(line.convertedCredit) - Number(line.convertedDebit), 0);
//   return { settings: parseTaxSettings(settings?.value), currency: context.business.primaryCurrency, balance: Math.round(balance * 100) / 100, canPay: context.perms.has("accounting:create"), accounts: financialAccounts.map(financialAccount => ({ id: financialAccount.id, name: financialAccount.name })),
//     months: [...months].sort((left, right) => right[0].localeCompare(left[0])).map(([month, totals]) => ({ month, ...totals, net: totals.collected - totals.returned })),
//     remittances: lines.filter(line => line.entry.source === "TAX_REMITTANCE").map(line => ({ id: line.entry.id, number: line.entry.number, date: line.entry.date.toISOString().slice(0, 10), amount: Number(line.convertedDebit) - Number(line.convertedCredit), description: line.entry.description })) };
// }
// /** Pay the tax authority: Dr 2300 Sales Tax Payable / Cr bank. Follows the "financial corrections" approval rule. */
// export async function remitTax(input: unknown) {
//   return safe(async () => {
//     const context = await getRequestContext("accounting:create"), data = TaxPayment.parse(input), policy = await getPolicy(db, context.businessId);
//     await assertMemberCashAccounts(db, context, [data.financialAccountId]);
//     if (needsApproval("TAX_REMITTANCE", policy, data.amount, context.perms.has("accounting:approve"))) {
//       await dryRun(db, tx => remitTaxEntry(tx, { ...data, businessId: context.businessId, userId: context.userId }));
//       const approvalRequest = await db.$transaction(tx => requestApproval(tx, { businessId: context.businessId, type: "TAX_REMITTANCE", entityId: "-", payload: data, requestedBy: context.userId, summary: `Sales tax remittance ${data.period} ${data.amount.toFixed(2)} ${context.business.primaryCurrency}`, amount: data.amount, currency: context.business.primaryCurrency }));
//       revalidatePath("/dashboard/approvals"); return { pending: true as const, approvalId: approvalRequest.id };
//     }
//     await db.$transaction(async tx => { const journalEntry = await remitTaxEntry(tx, { ...data, businessId: context.businessId, userId: context.userId }); await audit(tx, context, "TAX_REMITTANCE", "JournalEntry", journalEntry.id, data); });
//     revalidatePath("/dashboard/tax");
//   });
// }
