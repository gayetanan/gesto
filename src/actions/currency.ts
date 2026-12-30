// "use server";
// import { z } from "zod";
// import { revalidatePath } from "next/cache";
// import { db } from "@/lib/db";
// import { getRequestContext } from "@/lib/context";
// import { safe } from "@/lib/safe";
// import { audit } from "@/lib/audit";
// import { faBalances } from "@/lib/ledger";
// import { addRate, createExchange } from "@/lib/exchange";
// import { revaluationPreview, postRevaluation } from "@/lib/revaluation";
// import { cashAccountScope, assertMemberCashAccounts } from "@/lib/cashaccess";

// const day = (date: Date) => date.toISOString().slice(0, 10);
// /** Chaje done paj deviz la: kont, balans, to chanj, dènye echanj. */
// export async function currencyData() {
//   const context = await getRequestContext("transfers:read");
//   const [accounts, balances, rates, exchangeValue, currencyValue] = await Promise.all([db.financialAccount.findMany({ where: { businessId: context.businessId, active: true, ...cashAccountScope(context.member.branchId) }, orderBy: { name: "asc" } }), faBalances(db, context.businessId),
//     db.exchangeRate.findMany({ where: { businessId: context.businessId }, orderBy: { effectiveDate: "desc" }, take: 30 }), db.currencyExchange.findMany({ where: { businessId: context.businessId }, orderBy: { date: "desc" }, take: 50 }), db.currency.findMany({ where: { businessId: context.businessId } })]);
//   const accountNameById = new Map(accounts.map(account => [account.id, account.name]));
//   const autoMonthEndSetting = await db.businessSetting.findUnique({ where: { businessId_key: { businessId: context.businessId, key: "auto_month_end" } } });
//   return { autoMonthEnd: autoMonthEndSetting?.value === true, primary: context.business.primaryCurrency, currencies: currencyValue.map(currency => currency.code), canRate: context.perms.has("accounting:create"), canExchange: context.perms.has("transfers:create"),
//     accounts: accounts.map(account => ({ id: account.id, name: account.name, currency: account.currency, balance: balances.get(account.id) ?? 0 })),
//     rates: rates.map(rate => ({ id: rate.id, from: rate.fromCode, to: rate.toCode, rate: Number(rate.rate), date: day(rate.effectiveDate) })),
//     exchanges: exchangeValue.map(exchange => ({ id: exchange.id, date: day(exchange.date), source: accountNameById.get(exchange.sourceAccountId) ?? "", dest: accountNameById.get(exchange.destAccountId) ?? "", amount: Number(exchange.amount), destAmount: Number(exchange.destAmount), rate: Number(exchange.rate), fx: Number(exchange.fxDifference) })) };
// }
// /** Anrejistre yon nouvo to chanj ant de deviz pou yon dat. */
// export async function addRateAction(input: unknown) {
//   return safe(async () => { const context = await getRequestContext("accounting:create");
//     const data = z.object({ from: z.string().length(3), to: z.string().length(3), rate: z.coerce.number().positive(), date: z.string().optional() }).parse(input);
//     await db.$transaction(async tx => { const rate = await addRate(tx, { businessId: context.businessId, from: data.from, to: data.to, rate: data.rate, date: data.date ? new Date(data.date + "T00:00:00Z") : undefined, userId: context.userId }); await audit(tx, context, "RATE_ADD", "ExchangeRate", rate.id, data); });
//     revalidatePath("/dashboard/currency"); });
// }
// /** Echanje lajan ant de kont ki gen deviz diferan (pa egzanp USD → HTG) ak to a. */
// export async function exchangeAction(input: unknown) {
//   return safe(async () => { const context = await getRequestContext("transfers:create");
//     const data = z.object({ sourceId: z.string(), destId: z.string(), amount: z.coerce.number().positive(), rate: z.coerce.number().positive(), fee: z.coerce.number().min(0).default(0) }).parse(input);
//     await assertMemberCashAccounts(db, context, [data.sourceId, data.destId]);
//     await db.$transaction(async tx => { const exchange = await createExchange(tx, { businessId: context.businessId, ...data, userId: context.userId }); await audit(tx, context, "EXCHANGE", "CurrencyExchange", exchange.id, data); }, { timeout: 20000 });
//     revalidatePath("/dashboard/currency"); revalidatePath("/dashboard/transfers"); });
// }

// const toAsOfDate = (value?: string) => (value ? new Date(value + "T23:59:59.999Z") : new Date());
// /** Montre davans efè revalyasyon deviz la (gen/pèt chanj) san anrejistre anyen. */
// export async function revaluationPreviewAction(asOf?: string) {
//   return safe(async () => { const context = await getRequestContext("accounting:create"); return revaluationPreview(db, { businessId: context.businessId, asOf: toAsOfDate(asOf) }); });
// }
// /** Anrejistre revalyasyon deviz la nan jounal la (gen/pèt chanj ki pa reyalize). */
// export async function runRevaluationAction(asOf?: string) {
//   return safe(async () => { const context = await getRequestContext("accounting:create");
//     const postedCountValue = await db.$transaction(async tx => { const postedCount = await postRevaluation(tx, { businessId: context.businessId, asOf: toAsOfDate(asOf), userId: context.userId }); await audit(tx, context, "REVALUATION", "FinancialAccount", context.businessId, { asOf, accounts: postedCount }); return postedCount; }, { timeout: 30000 });
//     revalidatePath("/dashboard/currency"); return postedCountValue; });
// }

// /** Aktive oswa dezaktive revalyasyon otomatik chak fen mwa. */
// export async function setAutoMonthEnd(on: boolean) {
//   return safe(async () => { const context = await getRequestContext("accounting:create"); const enabled = z.boolean().parse(on);
//     await db.businessSetting.upsert({ where: { businessId_key: { businessId: context.businessId, key: "auto_month_end" } }, update: { value: enabled }, create: { businessId: context.businessId, key: "auto_month_end", value: enabled } }); revalidatePath("/dashboard/currency"); });
// }
