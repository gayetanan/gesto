// import { Prisma } from "../generated/prisma/client";
// import { latestRate } from "./accounting";
// export type Tx = Prisma.TransactionClient;
// export type NumericInput = Prisma.Decimal | number | string;
// /** Konvèti yon valè an Decimal (kalkil lajan san erè awondi). */
// export const toDecimal = (value: NumericInput) => new Prisma.Decimal(value);
// /** Fòmate yon nimewo dokiman (pa egzanp ORD-000123). */
// export const formatNumber = (prefix: string, sequence: number) => `${prefix}-${String(sequence).padStart(6, "0")}`;
// /** Jwenn ID yon kont kontab pa kòd li (erè si li pa egziste). */
// export const acctByCode = async (tx: Tx, businessId: string, code: string) => (await tx.chartOfAccount.findUniqueOrThrow({ where: { businessId_code: { businessId, code } } })).id;
// /** Jwenn yon kont kontab pa kòd, oswa kreye l si li pa egziste. */
// export const ensureAccount = async (tx: Tx, businessId: string, code: string, name: string, type: "ASSET" | "LIABILITY" | "EQUITY" | "REVENUE" | "EXPENSE") =>
//   (await tx.chartOfAccount.upsert({ where: { businessId_code: { businessId, code } }, update: {}, create: { businessId, code, name, type } })).id;
// /** To pou konvèti yon deviz an deviz prensipal antrepriz la. */
// export async function rateFor(tx: Tx, businessId: string, currency: string) {
//   const business = await tx.business.findUniqueOrThrow({ where: { id: businessId } });
//   return latestRate(tx, businessId, currency, business.primaryCurrency);
// }
// /** Journal line helper; pass financialAccountId so the cash/bank account balance can be computed. */
// export const journalLine = (accountId: string, side: "debit" | "credit", amount: NumericInput, currency: string, rate: NumericInput, financialAccountId?: string) =>
//   ({ accountId, [side]: amount.toString(), currency, rate: rate.toString(), ...(financialAccountId ? { financialAccountId } : {}) });
// /** Balance per financial account in its own currency (debit − credit). */
// export async function faBalances(db: Tx, businessId: string) {
//   const groups = await db.journalEntryLine.groupBy({ by: ["financialAccountId"], where: { financialAccountId: { not: null }, entry: { businessId } }, _sum: { debit: true, credit: true } });
//   return new Map(groups.map(group => [group.financialAccountId as string, Number(group._sum.debit ?? 0) - Number(group._sum.credit ?? 0)]));
// }
