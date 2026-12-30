// import { postEntry, latestRate } from "./accounting";
// import { toDecimal, ensureAccount, journalLine, type Tx, type NumericInput } from "./ledger";
// export type RevalKind = "CASH" | "AR" | "AP";
// /** Target value (foreign balance × rate) minus what is already booked in the primary currency. */
// export const revaluationAdjustment = (foreign: NumericInput, rate: NumericInput, carrying: NumericInput) => toDecimal(foreign).mul(rate).toDecimalPlaces(2).sub(carrying);
// /** Cash & receivables: value up = gain. Payables (liability): value up = loss. gain ⇔ the ledger account is debited. */
// export const revalEffect = (kind: RevalKind, adjustment: number) => { const isGain = adjustment > 0; return { gain: kind === "AP" ? !isGain : isGain, chartSide: (kind === "AP" ? (isGain ? "credit" : "debit") : isGain ? "debit" : "credit") as "debit" | "credit" }; };

// /** Kalkile efè revalyasyon deviz (gen/pèt) pou chak kont an lòt deviz. */
// export async function revaluationPreview(tx: Tx, input: { businessId: string; asOf: Date }) {
//   const primary = (await tx.business.findUniqueOrThrow({ where: { id: input.businessId } })).primaryCurrency, out: { kind: RevalKind; key: string; chartAccountId: string; name: string; currency: string; foreign: number; rate: number; carrying: number; target: number; adjustment: number }[] = [];
//   const upTo = { lte: input.asOf };
//   // 1) cash / bank accounts in foreign currency
//   for (const financialAccount of await tx.financialAccount.findMany({ where: { businessId: input.businessId, active: true, currency: { not: primary } }, orderBy: { name: "asc" } })) {
//     const balanceTotals = await tx.journalEntryLine.aggregate({ where: { financialAccountId: financialAccount.id, entry: { businessId: input.businessId, date: upTo } }, _sum: { debit: true, credit: true, convertedDebit: true, convertedCredit: true } });
//     const recordedTotals = await tx.journalEntryLine.aggregate({ where: { accountId: financialAccount.chartAccountId, entry: { businessId: input.businessId, source: "REVALUATION", sourceId: financialAccount.id, date: upTo } }, _sum: { convertedDebit: true, convertedCredit: true } });
//     const foreign = toDecimal(balanceTotals._sum.debit ?? 0).sub(balanceTotals._sum.credit ?? 0), carrying = toDecimal(balanceTotals._sum.convertedDebit ?? 0).sub(balanceTotals._sum.convertedCredit ?? 0).add(recordedTotals._sum.convertedDebit ?? 0).sub(recordedTotals._sum.convertedCredit ?? 0);
//     const rate = await latestRate(tx, input.businessId, financialAccount.currency, primary, input.asOf);
//     out.push({ kind: "CASH", key: financialAccount.id, chartAccountId: financialAccount.chartAccountId, name: financialAccount.name, currency: financialAccount.currency, foreign: foreign.toNumber(), rate: rate.toNumber(), carrying: carrying.toNumber(), target: foreign.mul(rate).toDecimalPlaces(2).toNumber(), adjustment: revaluationAdjustment(foreign, rate, carrying).toNumber() });
//   }
//   // 2) open payables (2000) and receivables (1100) in foreign currency
//   for (const [kind, codeNo] of [["AP", "2000"], ["AR", "1100"]] as const) {
//     const chartOfAccount = await tx.chartOfAccount.findUnique({ where: { businessId_code: { businessId: input.businessId, code: codeNo } } }); if (!chartOfAccount) continue;
//     const groups = await tx.journalEntryLine.groupBy({ by: ["currency"], where: { accountId: chartOfAccount.id, currency: { not: primary }, entry: { businessId: input.businessId, date: upTo } }, _sum: { debit: true, credit: true, convertedDebit: true, convertedCredit: true } });
//     for (const group of groups) {
//       const key = `${kind}:${group.currency}`, isPayable = kind === "AP";
//       const recordedTotals = await tx.journalEntryLine.aggregate({ where: { accountId: chartOfAccount.id, entry: { businessId: input.businessId, source: "REVALUATION", sourceId: key, date: upTo } }, _sum: { convertedDebit: true, convertedCredit: true } });
//       const signedBalance = (debit: NumericInput, credit: NumericInput) => (isPayable ? toDecimal(credit).sub(debit) : toDecimal(debit).sub(credit));
//       const foreign = signedBalance(group._sum.debit ?? 0, group._sum.credit ?? 0), carrying = signedBalance(group._sum.convertedDebit ?? 0, group._sum.convertedCredit ?? 0).add(signedBalance(recordedTotals._sum.convertedDebit ?? 0, recordedTotals._sum.convertedCredit ?? 0));
//       const rate = await latestRate(tx, input.businessId, group.currency, primary, input.asOf);
//       out.push({ kind, key, chartAccountId: chartOfAccount.id, name: `${kind} ${group.currency}`, currency: group.currency, foreign: foreign.toNumber(), rate: rate.toNumber(), carrying: carrying.toNumber(), target: foreign.mul(rate).toDecimalPlaces(2).toNumber(), adjustment: revaluationAdjustment(foreign, rate, carrying).toNumber() });
//     }
//   }
//   return { primary, rows: out };
// }
// /** Unrealised FX at period end (cash, AP, AR in foreign currency). Idempotent at the same rate. Gain → 4200, loss → 5400; lines carry no financialAccountId so bank balances are untouched. */
// export async function postRevaluation(tx: Tx, input: { businessId: string; asOf: Date; userId: string }) {
//   const { primary, rows } = await revaluationPreview(tx, input); let postedCount = 0;
//   for (const revaluation of rows.filter(item => Math.abs(item.adjustment) >= 0.005)) {
//     const absoluteAdjustment = Math.abs(revaluation.adjustment), effect = revalEffect(revaluation.kind, revaluation.adjustment), fxAccountId = await ensureAccount(tx, input.businessId, effect.gain ? "4200" : "5400", effect.gain ? "Foreign Exchange Gain" : "Foreign Exchange Loss", effect.gain ? "REVENUE" : "EXPENSE");
//     await postEntry(tx, { businessId: input.businessId, date: input.asOf, description: `Revaluation ${revaluation.name} @ ${revaluation.rate}`, source: "REVALUATION", sourceId: revaluation.key, createdBy: input.userId,
//       lines: effect.chartSide === "debit" ? [journalLine(revaluation.chartAccountId, "debit", absoluteAdjustment, primary, 1), journalLine(fxAccountId, "credit", absoluteAdjustment, primary, 1)] : [journalLine(fxAccountId, "debit", absoluteAdjustment, primary, 1), journalLine(revaluation.chartAccountId, "credit", absoluteAdjustment, primary, 1)] });
//     postedCount++;
//   }
//   return postedCount;
// }

// /** Last millisecond of the previous month (UTC): the "as of" date for the automatic month-end tasks that run on the 1st. */
// export const previousMonthEnd = (now: Date) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0, 23, 59, 59, 999));
