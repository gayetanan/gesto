"use client";
import { usePrompt } from "@/components/prompt";
import { AttachmentsButton } from "@/components/attachments";
import { useState } from "react";
import { useTranslator } from "@/i18n/provider";
import { createDebtAction, payDebtAction, cancelDebtAction } from "@/actions/finance";
import { useRun, form, Modal, ErrorText, Badge, Table, Select } from "@/components/ui";
type D = Awaited<ReturnType<typeof import("@/actions/finance").debtsData>>;

/** Entèfas dèt: kreye, peye, anile. */
export default function Client({ d: data }: { d: D }) {
  const [ask, promptEl] = usePrompt();
  const { translator: t, money, date } = useTranslator(); const { pending, err, setErr, run } = useRun(); const [kind, setKind] = useState(""); const [paying, setM] = useState<null | "new" | D["rows"][number]>(null);
  const rows = data.rows.filter(row => !kind || row.kind === kind);
  const sum = (key: string) => data.rows.filter(row => row.kind === key && !["PAID", "CANCELLED"].includes(row.status)).reduce((total, row) => total + row.amount - row.paid, 0);
  return (<main className="space-y-4 p-4 md:p-8">
    <div className="flex flex-wrap items-center gap-3"><h1 className="text-2xl font-semibold">{t("t_debts")}</h1>
      <select className="input w-44" value={kind} onChange={event => setKind(event.target.value)}><option value="">–</option><option value="PAYABLE">{t("payable")}</option><option value="RECEIVABLE">{t("receivable")}</option></select>
      {data.flags.create && <button className="btn ml-auto" onClick={() => { setErr(""); setM("new"); }}>+ {t("new")}</button>}</div>
    <div className="grid grid-cols-2 gap-3 text-sm"><div className="card"><p className="text-sub">{t("payable")}</p><p className="text-xl font-semibold">{money(sum("PAYABLE"))}</p></div><div className="card"><p className="text-sub">{t("receivable")}</p><p className="text-xl font-semibold">{money(sum("RECEIVABLE"))}</p></div></div>
    <Table empty={t("none")} head={["", t("party"), t("amount"), t("paid"), t("balance"), t("dueDate"), t("status"), ""]} rows={rows.map(row => [row.kind === "PAYABLE" ? t("payable") : t("receivable"), row.party, money(row.amount, row.currency), money(row.paid), money(row.amount - row.paid),
      row.due ? date(row.due) : "–", <Badge key="s" tone={row.status === "PAID" ? "ok" : row.status === "OVERDUE" ? "bad" : row.status === "CANCELLED" ? undefined : "warn"}>{t("st_" + row.status)}</Badge>,
      <span key="a" className="space-x-3 whitespace-nowrap"><AttachmentsButton entity="Debt" entityId={row.id} />{data.flags.pay && !["PAID", "CANCELLED"].includes(row.status) && <button className="underline" onClick={() => { setErr(""); setM(row); }}>{t("pay")}</button>}
        {data.flags.cancel && row.paid === 0 && row.status !== "CANCELLED" && <button className="underline" disabled={pending} onClick={async () => { const reason = await ask(t("u_reason")); if (reason !== null) run(() => cancelDebtAction(row.id, reason)); }}>{t("cancelDebt")}</button>}</span>])} />
    {paying === "new" && <Modal title={t("t_debts")} onClose={() => setM(null)}><form className="space-y-2" onSubmit={event => { const values = form(event); run(() => createDebtAction(values), () => setM(null)); }}>
      <select name="kind" className="input"><option value="PAYABLE">{t("payable")}</option><option value="RECEIVABLE">{t("receivable")}</option></select><input name="partyName" required className="input" placeholder={t("party")} />
      <div className="grid grid-cols-2 gap-2"><input name="amount" type="number" step="any" min="0" required className="input" placeholder={t("amount")} /><select name="currency" className="input" defaultValue={data.primary}>{data.currencies.map(currency => <option key={currency}>{currency}</option>)}</select></div>
      <label className="block text-sm">{t("dueDate")}<input name="dueDate" type="date" className="input mt-1" /></label>
      <Select name="financialAccountId" items={data.accounts.map(account => ({ id: account.id, name: `${account.name} (${account.currency})` }))} placeholder={t("u_no_journal_entry_opening_balance")} />
      <ErrorText e={err} /><button className="btn w-full" disabled={pending}>{t("create")}</button></form></Modal>}
    {paying && paying !== "new" && <Modal title={`${t("pay")} – ${paying.party}`} onClose={() => setM(null)}><form className="space-y-2" onSubmit={event => { const values = form(event); run(() => payDebtAction({ debtId: (paying as any).id, ...values }), () => setM(null)); }}>
      <Select name="financialAccountId" required items={data.accounts.filter(account => account.currency === paying.currency).map(account => ({ id: account.id, name: account.name }))} />
      <input name="amount" type="number" step="any" min="0" required defaultValue={paying.amount - paying.paid} className="input" /><ErrorText e={err} /><button className="btn w-full" disabled={pending}>{t("pay")}</button></form></Modal>}
  {promptEl}</main>);
}
