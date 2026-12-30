// import { AppError } from "@/lib/app-error";
// import { postEntry } from "./accounting";
// import { toDecimal, ensureAccount, rateFor, journalLine, type Tx, type NumericInput } from "./ledger";

// /** dest + fee − source, all converted to the primary currency and rounded like postEntry does. >0 = FX gain, <0 = FX loss. */
// export function fxDifference(input: { amount: NumericInput; fee: NumericInput; destAmount: NumericInput; rateSrc: NumericInput; rateDst: NumericInput }) {
//   const round2 = (value: ReturnType<typeof toDecimal>) => value.toDecimalPlaces(2);
//   return round2(toDecimal(input.destAmount).mul(input.rateDst)).add(round2(toDecimal(input.fee).mul(input.rateSrc))).sub(round2(toDecimal(input.amount).add(input.fee).mul(input.rateSrc)));
// }
// /** Anrejistre yon to chanj apre verifikasyon de deviz yo egziste. */
// export async function addRate(tx: Tx, input: { businessId: string; from: string; to: string; rate: number; date?: Date; userId: string }) {
//   if (input.from === input.to) throw new AppError("Currencies must differ");
//   await Promise.all([input.from, input.to].map(currencyCode => tx.currency.findFirstOrThrow({ where: { businessId: input.businessId, code: currencyCode } })));
//   return tx.exchangeRate.create({ data: { businessId: input.businessId, fromCode: input.from, toCode: input.to, rate: input.rate, effectiveDate: input.date ?? new Date(), createdBy: input.userId } });
// }
// /** Currency exchange between two cash/bank accounts at a manually entered rate. Booked at the system rates; the gap goes to FX gain (4200) or loss (5400). */
// export async function createExchange(tx: Tx, input: { businessId: string; sourceId: string; destId: string; amount: number; rate: number; fee?: number; reference?: string; userId: string }) {
//   const [source, destination] = await Promise.all([tx.financialAccount.findFirstOrThrow({ where: { id: input.sourceId, businessId: input.businessId } }), tx.financialAccount.findFirstOrThrow({ where: { id: input.destId, businessId: input.businessId } })]);
//   if (source.currency === destination.currency) throw new AppError("Use a regular transfer for same-currency accounts");
//   const fee = input.fee ?? 0, destAmount = toDecimal(input.amount).mul(input.rate).toDecimalPlaces(2), [sourceRate, destinationRate] = await Promise.all([rateFor(tx, input.businessId, source.currency), rateFor(tx, input.businessId, destination.currency)]);
//   const diff = fxDifference({ amount: input.amount, fee, destAmount, rateSrc: sourceRate, rateDst: destinationRate }), primary = (await tx.business.findUniqueOrThrow({ where: { id: input.businessId } })).primaryCurrency;
//   const lines = [journalLine(destination.chartAccountId, "debit", destAmount, destination.currency, destinationRate, destination.id), journalLine(source.chartAccountId, "credit", toDecimal(input.amount).add(fee), source.currency, sourceRate, source.id)];
//   if (fee > 0) lines.push(journalLine(await ensureAccount(tx, input.businessId, "5300", "Bank & Transfer Fees", "EXPENSE"), "debit", fee, source.currency, sourceRate));
//   if (diff.gt(0)) lines.push(journalLine(await ensureAccount(tx, input.businessId, "4200", "Foreign Exchange Gain", "REVENUE"), "credit", diff, primary, 1));
//   if (diff.lt(0)) lines.push(journalLine(await ensureAccount(tx, input.businessId, "5400", "Foreign Exchange Loss", "EXPENSE"), "debit", diff.abs(), primary, 1));
//   const journalEntry = await postEntry(tx, { businessId: input.businessId, description: `Exchange ${source.name} → ${destination.name}`, source: "EXCHANGE", sourceId: source.id, createdBy: input.userId, lines });
//   return tx.currencyExchange.create({ data: { businessId: input.businessId, sourceAccountId: source.id, destAccountId: destination.id, amount: input.amount, destAmount, rate: input.rate, fee, fxDifference: diff, reference: input.reference ?? journalEntry.number, createdBy: input.userId } });
// }
