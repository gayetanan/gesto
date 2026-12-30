// import { Prisma } from "../generated/prisma/client";
// const toDecimal = (value: Prisma.Decimal | number | string) => new Prisma.Decimal(value);
// export type Line = { accountId: string; debit?: number | string; credit?: number | string; currency: string; rate?: number | string; financialAccountId?: string };

// /** Post a balanced double-entry journal entry. Throws if debits != credits (in converted/home currency). */
// export async function postEntry(tx: Prisma.TransactionClient, input: {
//   businessId: string; branchId?: string; date?: Date; description: string; source?: string; sourceId?: string; createdBy: string; lines: Line[];
// }) {
//   const date = input.date ?? new Date();
//   const closed = await tx.financialPeriod.findFirst({ where: { businessId: input.businessId, closed: true, startDate: { lte: date }, endDate: { gte: date } } });
//   if (closed) throw new Error("PERIOD_CLOSED: use a corrective entry");
//   // Yon kont gwoup (ex: "Mobile USA") pa janm resevwa ekriti: se kont pitit li yo (Zelle, CashApp) ki resevwa yo.
//   const groups = await tx.chartOfAccount.findMany({ where: { id: { in: [...new Set(input.lines.map(line => line.accountId))] }, isGroup: true }, select: { code: true } });
//   if (groups.length) throw new Error(`GROUP_ACCOUNT: ${groups.map(group => group.code).join(", ")} is a group; post to one of its sub-accounts`);
//   let totalDebit = toDecimal(0), totalCredit = toDecimal(0);
//   const lines = input.lines.map(line => {
//     const rate = toDecimal(line.rate ?? 1), debit = toDecimal(line.debit ?? 0), credit = toDecimal(line.credit ?? 0);
//     const convertedDebit = debit.mul(rate).toDecimalPlaces(2), convertedCredit = credit.mul(rate).toDecimalPlaces(2);
//     totalDebit = totalDebit.add(convertedDebit); totalCredit = totalCredit.add(convertedCredit);
//     return { accountId: line.accountId, debit: debit, credit: credit, currency: line.currency, exchangeRate: rate, convertedDebit: convertedDebit, convertedCredit: convertedCredit, financialAccountId: line.financialAccountId ?? null };
//   });
//   if (!totalDebit.equals(totalCredit) || totalDebit.isZero()) throw new Error(`UNBALANCED_ENTRY dr=${totalDebit} cr=${totalCredit}`);
//   const count = await tx.journalEntry.count({ where: { businessId: input.businessId } });
//   return tx.journalEntry.create({ data: {
//     businessId: input.businessId, branchId: input.branchId, date, description: input.description, source: input.source, sourceId: input.sourceId,
//     createdBy: input.createdBy, number: `JE-${String(count + 1).padStart(6, "0")}`, lines: { create: lines } } });
// }

// /** Reversal: never delete validated transactions. */
// export async function reverseEntry(tx: Prisma.TransactionClient, entryId: string, userId: string, reason: string) {
//   const journalEntry = await tx.journalEntry.findUniqueOrThrow({ where: { id: entryId }, include: { lines: true } });
//   const reversal = await postEntry(tx, { businessId: journalEntry.businessId, branchId: journalEntry.branchId ?? undefined, description: `REVERSAL of ${journalEntry.number}: ${reason}`, source: "REVERSAL", sourceId: journalEntry.id, createdBy: userId,
//     lines: journalEntry.lines.map(line => ({ accountId: line.accountId, debit: line.credit.toString(), credit: line.debit.toString(), currency: line.currency, rate: line.exchangeRate.toString(), financialAccountId: line.financialAccountId ?? undefined })) });
//   await tx.journalEntry.update({ where: { id: reversal.id }, data: { reversalOfId: journalEntry.id } });
//   return reversal;
// }

// /** Jwenn dènye to chanj ant de deviz nan yon dat (dirèk oswa envès). */
// export async function latestRate(tx: Prisma.TransactionClient, businessId: string, from: string, to: string, at = new Date()) {
//   if (from === to) return toDecimal(1);
//   const find = (fromCurrency: string, toCurrency: string) => tx.exchangeRate.findFirst({ where: { businessId, fromCode: fromCurrency, toCode: toCurrency, effectiveDate: { lte: at } }, orderBy: { effectiveDate: "desc" } });
//   const rate = await find(from, to);
//   if (rate) return rate.rate;
//   const inventory = await find(to, from); // manual rates are usable in both directions
//   if (inventory) return toDecimal(1).div(inventory.rate).toDecimalPlaces(6);
//   throw new Error(`NO_RATE ${from}->${to}`);
// }

// /** Jwenn ID yon kont kontab pa kòd li. */
// export async function accountIdByCode(tx: Prisma.TransactionClient, businessId: string, code: string) {
//   return (await tx.chartOfAccount.findUniqueOrThrow({ where: { businessId_code: { businessId, code } } })).id;
// }
