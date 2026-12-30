// import { AppError } from "@/lib/app-error";
// import { z } from "zod";
// import { postEntry } from "./accounting";
// import { ensureAccount, rateFor, journalLine, type Tx } from "./ledger";
// export const TaxPayment = z.object({ financialAccountId: z.string(), amount: z.coerce.number().positive(), date: z.string(), period: z.string().trim().max(40).default(""), reference: z.string().trim().max(60).default("") });
// export type TaxPayment = z.infer<typeof TaxPayment>;
// /** Dr 2300 Sales Tax Payable / Cr bank (tagged). Never more than what is owed. */
// export async function remitTaxEntry(tx: Tx, input: TaxPayment & { businessId: string; userId: string }) {
//   const financialAccount = await tx.financialAccount.findFirstOrThrow({ where: { id: input.financialAccountId, businessId: input.businessId } }), business = await tx.business.findUniqueOrThrow({ where: { id: input.businessId } });
//   if (financialAccount.currency !== business.primaryCurrency) throw new AppError("Use a " + business.primaryCurrency + " account");
//   const taxAccountId = await ensureAccount(tx, input.businessId, "2300", "Sales Tax Payable", "LIABILITY"), owed = await tx.journalEntryLine.aggregate({ where: { accountId: taxAccountId, entry: { businessId: input.businessId } }, _sum: { convertedCredit: true, convertedDebit: true } });
//   const balance = Number(owed._sum.convertedCredit ?? 0) - Number(owed._sum.convertedDebit ?? 0); if (input.amount > balance + 0.004) throw new AppError(`Amount exceeds the tax owed (${balance.toFixed(2)})`);
//   return postEntry(tx, { businessId: input.businessId, date: new Date(input.date + "T12:00:00Z"), description: `Sales tax remittance${input.period ? " " + input.period : ""}${input.reference ? " · " + input.reference : ""}`, source: "TAX_REMITTANCE", createdBy: input.userId,
//     lines: [journalLine(taxAccountId, "debit", input.amount, financialAccount.currency, await rateFor(tx, input.businessId, financialAccount.currency)), journalLine(financialAccount.chartAccountId, "credit", input.amount, financialAccount.currency, 1, financialAccount.id)] });
// }
