"use client";
import { useState } from "react";
import { useTranslator } from "@/i18n/provider";
import { addRateAction, exchangeAction, revaluationPreviewAction, runRevaluationAction, setAutoMonthEnd } from "@/actions/currency";
import { useRun, form, ErrorText, Table, Select } from "@/components/ui";
type D = Awaited<ReturnType<typeof import("@/actions/currency").currencyData>>;
/** Entèfas deviz: to chanj, echanj ant kont, revalyasyon. */
export default function Client({ d: data }: { d: D }) {
  const { translator: t, money, date } = useTranslator(); const { pending, err, run } = useRun(); const [asOf, setAsOf] = useState(""); const [revaluation, setRv] = useState<Extract<Awaited<ReturnType<typeof import("@/actions/currency").revaluationPreviewAction>>, { ok: true }>["data"] | null>(null); const [amount, setAmount] = useState(0); const [rate, setRate] = useState(0);
  const opts = data.accounts.map(account => ({ id: account.id, name: `${account.name} (${account.currency})` }));
  return (<main className="space-y-5 p-4 md:p-8"><h1 className="text-2xl font-semibold">{t("t_currency")}</h1>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">{data.accounts.map(account => <div key={account.id} className="card text-sm"><p className="text-sub">{account.name}</p><p className="font-semibold">{money(account.balance, account.currency)}</p></div>)}</div>
    {data.canExchange && <form className="card grid gap-2 md:grid-cols-6" onSubmit={event => { const values = form(event); run(() => exchangeAction(values)); }}><h2 className="font-semibold md:col-span-6">{t("exchange")}</h2>
      <Select name="sourceId" required items={opts} placeholder={t("source")} /><Select name="destId" required items={opts} placeholder={t("destination")} />
      <input name="amount" type="number" step="any" min="0" required placeholder={t("amount")} className="input" onChange={event => setAmount(Number(event.target.value) || 0)} />
      <input name="rate" type="number" step="any" min="0" required placeholder={t("rate")} className="input" onChange={event => setRate(Number(event.target.value) || 0)} />
      <input name="fee" type="number" step="any" min="0" placeholder={t("fee")} className="input" /><button className="btn" disabled={pending}>{t("exchange")}</button>
      <p className="text-sm text-sub md:col-span-6">{t("received")}: {money(amount * rate)}</p><div className="md:col-span-6"><ErrorText e={err} /></div></form>}
    <Table empty={t("none")} head={[t("date"), t("source"), t("destination"), t("amount"), t("received"), t("rate"), t("fxResult")]} rows={data.exchanges.map(exchange => [date(exchange.date), exchange.source, exchange.dest, money(exchange.amount), money(exchange.destAmount), exchange.rate, money(exchange.fx, data.primary)])} />
    {data.canRate && <section className="card space-y-3"><h2 className="font-semibold">{t("revaluation")}</h2><p className="text-sm text-sub">{t("revalNote")}</p>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" defaultChecked={data.autoMonthEnd} disabled={pending} onChange={event => run(() => setAutoMonthEnd(event.target.checked))} />{t("autoMonthEnd")}</label>
      <div className="flex flex-wrap items-end gap-2"><label className="text-xs">{t("asOfDate")}<input type="date" className="input" value={asOf} onChange={event => { setAsOf(event.target.value); setRv(null); }} /></label>
        <button className="rounded-md border border-border px-4 py-2 text-sm" disabled={pending} onClick={() => run(() => revaluationPreviewAction(asOf || undefined), previous => setRv(previous))}>{t("preview")}</button>
        <button className="btn" disabled={pending || !revaluation} onClick={() => run(() => runRevaluationAction(asOf || undefined), () => setRv(null))}>{t("postRevaluation")}</button></div>
      {revaluation && <Table empty={t("none")} head={[t("account"), t("foreignBalance"), t("rate"), t("bookedValue"), t("newValue"), t("adjustment")]} rows={revaluation.rows.map(row => [row.name, money(row.foreign, row.currency), row.rate, money(row.carrying), money(row.target), money(row.adjustment, revaluation.primary)])} />}</section>}
    <h2 className="font-semibold">{t("rates")}</h2>
    {data.canRate && <form className="card flex flex-wrap items-end gap-2" onSubmit={event => { const values = form(event); run(() => addRateAction(values)); }}>
      <label className="text-xs">{t("fromCurrency")}<select name="from" className="input">{data.currencies.map(currency => <option key={currency}>{currency}</option>)}</select></label>
      <label className="text-xs">{t("toCurrency")}<select name="to" className="input" defaultValue={data.primary}>{data.currencies.map(currency => <option key={currency}>{currency}</option>)}</select></label>
      <input name="rate" type="number" step="any" min="0" required placeholder={t("rate")} className="input w-32" /><input name="date" type="date" className="input w-auto" /><button className="btn" disabled={pending}>{t("save")}</button></form>}
    <Table empty={t("none")} head={[t("date"), t("fromCurrency"), t("toCurrency"), t("rate")]} rows={data.rates.map(rate => [date(rate.date), rate.from, rate.to, rate.rate])} />
  </main>);
}
