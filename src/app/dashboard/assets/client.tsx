"use client";
import { useState } from "react";
import { useTranslator } from "@/i18n/provider";
import { createAssetAction, runDepreciationAction } from "@/actions/finance";
import { useRun, form, Modal, ErrorText, Table, Select } from "@/components/ui";
type D = Awaited<ReturnType<typeof import("@/actions/finance").assetsData>>;
/** Entèfas byen (immobilisation) ak amòtisman. */
export default function Client({ d: data }: { d: D }) {
  const { translator: t, money, date } = useTranslator(); const { pending, err, run } = useRun(); const [open, setOpen] = useState(false); const [msg, setMsg] = useState("");
  return (<main className="space-y-4 p-4 md:p-8"><div className="flex flex-wrap items-center gap-3"><h1 className="text-2xl font-semibold">{t("t_assets")}</h1>
    <div className="ml-auto flex gap-2">{data.flags.run && <button className="rounded-md border border-border px-4 py-2 text-sm" disabled={pending} onClick={() => run(runDepreciationAction, months => setMsg(`${months} ✓`))}>{t("runDepreciation")}</button>}
      {data.flags.create && <button className="btn" onClick={() => setOpen(true)}>+ {t("new")}</button>}</div></div>{msg && <p className="text-sm text-green-700">{msg}</p>}<ErrorText e={err} />
    <Table empty={t("none")} head={[t("description"), t("date"), t("cost"), t("usefulLife"), t("depreciation"), t("bookValue")]} rows={data.rows.map(row => [row.name, date(row.acquired), money(row.cost), row.life, `${row.method === "STRAIGHT_LINE" ? "SL" : "DB"} · ${row.booked}/${row.life}`, money(row.bookValue, data.primary)])} />
    {open && <Modal title={t("t_assets")} onClose={() => setOpen(false)}><form className="space-y-2" onSubmit={event => { const values = form(event); run(() => createAssetAction(values), () => setOpen(false)); }}>
      <input name="name" required className="input" placeholder={t("description")} /><div className="grid grid-cols-2 gap-2"><input name="cost" type="number" step="any" min="0" required className="input" placeholder={`${t("cost")} (${data.primary})`} /><input name="residual" type="number" step="any" min="0" className="input" placeholder={t("u_residual_value")} /></div>
      <div className="grid grid-cols-2 gap-2"><input name="acquiredAt" type="date" required className="input" /><input name="lifeMonths" type="number" min="1" required className="input" placeholder={t("usefulLife")} /></div>
      <select name="method" className="input"><option value="STRAIGHT_LINE">{t("u_straight_line")}</option><option value="DECLINING_BALANCE">{t("u_declining_balance")}</option></select>
      <Select name="financialAccountId" required items={data.accounts.map(account => ({ id: account.id, name: account.name }))} placeholder={t("account")} /><ErrorText e={err} /><button className="btn w-full" disabled={pending}>{t("save")}</button></form></Modal>}
  </main>);
}
