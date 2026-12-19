"use client";
import { usePrompt } from "@/components/prompt";
import { AttachmentsButton } from "@/components/attachments";
import { useState } from "react";
import { useTranslator } from "@/i18n/provider";
import { createExpenseAction, decideExpenseAction, reverseExpenseAction, toggleRecurring, runRecurringNow, setApprovalThreshold } from "@/actions/finance";
import { useRun, form, Modal, ErrorText, Badge, Table, Select } from "@/components/ui";
type D = Awaited<ReturnType<typeof import("@/actions/finance").expensesData>>;

/** Entèfas depans: lis, kreye, apwouve, anile, depans repetitif. */
export default function Client({ d: data }: { d: D }) {
  const [ask, promptEl] = usePrompt();
  const { translator: t, money, date } = useTranslator(); const { pending, err, run } = useRun(); const [open, setOpen] = useState(false); const [query, setQ] = useState("");
  const rows = data.rows.filter(row => !query || (row.number + row.category + row.description + row.account).toLowerCase().includes(query.toLowerCase()));
  const tone = (status: string) => status === "POSTED" ? "ok" : status === "PENDING_APPROVAL" ? "warn" : "bad";
  return (<main className="space-y-4 p-4 md:p-8">
    <div className="flex flex-wrap items-center gap-3"><h1 className="text-2xl font-semibold">{t("t_expenses")}</h1><input className="input max-w-xs" placeholder={t("search")} value={query} onChange={event => setQ(event.target.value)} />
      {data.flags.create && <button className="btn ml-auto" onClick={() => setOpen(true)}>+ {t("new")}</button>}</div>
    {data.flags.settings && <form className="flex items-center gap-2 text-sm" onSubmit={event => { const values = form(event); run(() => setApprovalThreshold(Number(values.th))); }}>{t("threshold")} ({data.primary}): <input name="th" type="number" min="0" defaultValue={data.threshold} className="input w-32" /><button className="rounded-md border border-border px-3 py-2">{t("save")}</button></form>}
    <ErrorText e={err} />
    <Table empty={t("none")} head={["#", t("date"), t("category"), t("account"), t("amount"), t("status"), ""]} rows={rows.map(row => [row.number, date(row.date), `${row.category}${row.description ? " – " + row.description : ""}`, row.account, money(row.amount, row.currency),
      <Badge key="s" tone={tone(row.status)}>{t("st_" + row.status)}</Badge>,
      <span key="a" className="space-x-3 whitespace-nowrap"><AttachmentsButton entity="Expense" entityId={row.id} />{row.status === "PENDING_APPROVAL" && data.flags.approve && <><button className="underline" disabled={pending} onClick={() => run(() => decideExpenseAction(row.id, true))}>{t("approve")}</button><button className="underline" disabled={pending} onClick={() => run(() => decideExpenseAction(row.id, false))}>{t("reject")}</button></>}
        {row.status === "POSTED" && data.flags.cancel && <button className="underline" disabled={pending} onClick={async () => { const reason = await ask(t("u_reason")); if (reason !== null) run(() => reverseExpenseAction(row.id, reason)); }}>{t("reverse")}</button>}</span>])} />
    <div className="flex items-center gap-3"><h2 className="font-semibold">{t("recurring")}</h2>{data.flags.create && <button className="rounded-md border border-border px-3 py-1 text-sm" disabled={pending} onClick={() => run(runRecurringNow)}>{t("run")}</button>}</div>
    <Table empty={t("none")} head={[t("category"), t("amount"), t("frequency"), t("nextRun"), t("account"), ""]} rows={data.recurring.map(row => [row.category, money(row.amount), row.frequency, date(row.next), row.account, <button key="t" className="underline" onClick={() => run(() => toggleRecurring(row.id))}>{row.active ? "ON" : "OFF"}</button>])} />
    {open && <Modal title={t("t_expenses")} onClose={() => setOpen(false)}><form className="space-y-2" onSubmit={event => { const values = form(event); run(() => createExpenseAction(values), () => setOpen(false)); }}>
      <select name="category" className="input">{data.categories.map(category => <option key={category}>{category}</option>)}</select>
      <div className="grid grid-cols-2 gap-2"><input name="amount" type="number" step="any" min="0" required placeholder={t("amount")} className="input" /><input name="date" type="date" className="input" /></div>
      <Select name="financialAccountId" required items={data.accounts.map(account => ({ id: account.id, name: `${account.name} (${account.currency})` }))} placeholder={t("account")} />
      {data.branches.length > 1 && <select name="branchId" className="input" defaultValue={data.defaultBranch}>{data.branches.map(branch => <option key={branch.id} value={branch.id}>{branch.name}</option>)}</select>}
      <input name="description" className="input" placeholder={t("description")} /><input name="attachmentUrl" type="url" className="input" placeholder={t("attachment")} />
      <select name="recurringFrequency" className="input"><option value="">{t("recurring")}: –</option>{["DAILY", "WEEKLY", "MONTHLY", "YEARLY"].map(frequency => <option key={frequency}>{frequency}</option>)}</select>
      <ErrorText e={err} /><button className="btn w-full" disabled={pending}>{t("save")}</button></form></Modal>}
  {promptEl}</main>);
}
