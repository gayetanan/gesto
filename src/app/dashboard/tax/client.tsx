"use client";
import { useState } from "react";
import Link from "next/link";
import { useTranslator } from "@/i18n/provider";
import { remitTax } from "@/actions/tax";
import { useRun, form, ErrorText, Badge, Table, Select } from "@/components/ui";
type D = Awaited<ReturnType<typeof import("@/actions/tax").taxData>>;
/** Entèfas taks sou vant: montan dwe, detay pa mwa, peye taks la. */
export default function Client({ d: data }: { d: D }) {
  const { translator: t, money } = useTranslator(); const { pending, err, run } = useRun(); const [ok, setOk] = useState(false);
  return (<main className="space-y-4 p-4 md:p-8"><div className="flex flex-wrap items-center gap-3"><h1 className="text-2xl font-semibold">{t("t_tax")}</h1>
      <Badge tone={data.settings.enabled ? "ok" : undefined}>{data.settings.enabled ? `${data.settings.name} ${data.settings.rate}%` : t("twofaOff")}</Badge><Link href="/dashboard/settings" className="ml-auto text-sm underline">{t("nav_settings")}</Link></div>
    <div className="card"><p className="text-sm text-sub">{t("taxOwed")}</p><p className="text-2xl font-semibold">{money(data.balance, data.currency)}</p></div>
    {data.canPay && <form className="card grid gap-2 md:grid-cols-6" onSubmit={event => { const values = form(event); setOk(false); run(() => remitTax(values), () => setOk(true)); }}><h2 className="font-semibold md:col-span-6">{t("taxRemit")}</h2>
      <Select name="financialAccountId" required items={data.accounts} placeholder={t("account")} /><input name="amount" type="number" step="any" min="0" required max={data.balance > 0 ? data.balance : undefined} defaultValue={data.balance > 0 ? data.balance : ""} className="input" placeholder={t("amount")} />
      <input name="date" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} className="input" /><input name="period" className="input" placeholder={t("taxPeriod")} /><input name="reference" className="input" placeholder={t("reference")} />
      <button className="btn" disabled={pending || data.balance <= 0}>{t("pay")}</button><div className="md:col-span-6"><ErrorText e={err} />{ok && <span className="text-sm text-green-700">{t("saved")}</span>}</div></form>}
    <h2 className="font-semibold">{t("taxByMonth")}</h2>
    <Table empty={t("none")} head={[t("r_month"), t("taxCollected"), t("taxReturned"), t("taxNet"), t("taxRemitted")]} rows={data.months.map(month => [month.month, money(month.collected), money(month.returned), money(month.net), money(month.remitted)])} />
    <h2 className="font-semibold">{t("taxRemittances")}</h2>
    <Table empty={t("none")} head={[t("date"), "#", t("description"), t("amount")]} rows={data.remittances.map(remittance => [remittance.date, remittance.number, remittance.description, money(remittance.amount, data.currency)])} />
    <p className="text-xs text-sub">{t("taxNote")}</p></main>);
}
