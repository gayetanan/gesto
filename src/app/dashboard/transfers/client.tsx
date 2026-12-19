"use client";
import { useTranslator } from "@/i18n/provider";
import { createTransferAction } from "@/actions/finance";
import { useRun, form, ErrorText, Table, Select } from "@/components/ui";
type D = Awaited<ReturnType<typeof import("@/actions/finance").transfersData>>;
/** Entèfas transfè lajan ant kont. */
export default function Client({ d: data }: { d: D }) {
  const { translator: t, money, date } = useTranslator(); const { pending, err, run } = useRun(); const opts = data.accounts.map(account => ({ id: account.id, name: `${account.name} (${account.currency})` }));
  return (<main className="space-y-4 p-4 md:p-8"><h1 className="text-2xl font-semibold">{t("t_transfers")}</h1>
    <h2 className="font-semibold">{t("treasury")}</h2>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">{data.accounts.map(account => <div key={account.id} className="card text-sm"><p className="text-sub">{account.name}</p><p className="font-semibold">{money(account.balance, account.currency)}</p></div>)}</div>
    {data.canCreate && <form className="card grid gap-2 md:grid-cols-6" onSubmit={event => { const values = form(event); run(() => createTransferAction(values)); }}>
      <Select name="sourceId" required items={opts} placeholder={t("source")} /><Select name="destId" required items={opts} placeholder={t("destination")} />
      <input name="amount" type="number" step="any" min="0" required placeholder={t("amount")} className="input" /><input name="fee" type="number" step="any" min="0" placeholder={t("fee")} className="input" />
      <input name="description" placeholder={t("description")} className="input" /><button className="btn" disabled={pending}>{t("create")}</button><div className="md:col-span-6"><ErrorText e={err} /></div></form>}
    <Table empty={t("none")} head={[t("date"), t("source"), t("destination"), t("amount"), t("fee"), t("reference")]} rows={data.rows.map(row => [date(row.date), row.source, row.dest, money(row.amount, row.currency), money(row.fee), row.reference])} />
  </main>);
}
