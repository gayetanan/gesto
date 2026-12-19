"use client";
import { usePrompt } from "@/components/prompt";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslator } from "@/i18n/provider";
import { updateLineAction, postRunAction, payRunAction, remitAction, reverseRunAction, deleteRunAction } from "@/actions/payroll";
import { useRun, ErrorText, Badge, Table } from "@/components/ui";
type PayrollRun = Awaited<ReturnType<typeof import("@/actions/payroll").getRun>>;
/** Entèfas detay yon pewòl: modifye liy, valide, peye, anile. */
export default function Client({ r: runValue }: { r: PayrollRun }) {
  const [ask, promptEl] = usePrompt();
  const { translator: t, money } = useTranslator(); const router = useRouter(); const { pending, err, run } = useRun(); const draft = runValue.status === "DRAFT";
  const financialAccount = () => (document.getElementById("fa") as HTMLSelectElement | null)?.value ?? "";
  return (<main className="space-y-4 p-4 md:p-8"><Link href="/dashboard/payroll" className="no-print text-sm text-sub underline">← {t("nav_payroll")}</Link>
    <div className="flex flex-wrap items-center gap-3"><h1 className="text-2xl font-semibold">{t("nav_payroll")} {runValue.period}</h1><Badge tone={runValue.status === "PAID" ? "ok" : "warn"}>{t("st_" + runValue.status)}</Badge>{runValue.paid && <span className="text-sm text-green-700">{t("runPaid")}</span>}{runValue.remitted && <span className="text-sm text-green-700">{t("runRemitted")}</span>}</div>
    <div className="grid grid-cols-3 gap-3 text-sm"><div className="card"><p className="text-sub">{t("gross")}</p><p className="text-xl font-semibold">{money(runValue.gross, runValue.currency)}</p></div><div className="card"><p className="text-sub">{t("deductionsT")}</p><p className="text-xl font-semibold">{money(runValue.deductions)}</p></div><div className="card"><p className="text-sub">{t("netPay")}</p><p className="text-xl font-semibold">{money(runValue.net)}</p></div></div><ErrorText e={err} />
    <Table empty={t("none")} head={[t("fullName"), t("baseSalary"), t("allowances"), t("deductionsT"), t("extraDeductions"), t("netPay"), ""]} rows={runValue.lines.map(line => [line.name, money(line.base), draft && runValue.flags.update ? <input key={"a" + line.id} type="number" min="0" step="any" className="input w-28" defaultValue={line.allowances} onBlur={event => run(() => updateLineAction({ lineId: line.id, runId: runValue.id, allowances: event.target.value || 0, extraDeductions: line.extra }))} /> : money(line.allowances), money(line.deductions),
      draft && runValue.flags.update ? <input key={"x" + line.id} type="number" min="0" step="any" className="input w-28" defaultValue={line.extra} onBlur={event => run(() => updateLineAction({ lineId: line.id, runId: runValue.id, allowances: line.allowances, extraDeductions: event.target.value || 0 }))} /> : money(line.extra), <b key="n">{money(line.net)}</b>,
      <Link key="s" className="underline" href={`/dashboard/payroll/${runValue.id}/payslip/${line.id}`}>{t("payslip")}</Link>])} />
    {runValue.flags.approve && <div className="no-print flex flex-wrap items-center gap-2">
      {draft && <button className="btn" disabled={pending} onClick={() => run(() => postRunAction(runValue.id))}>{t("postRun")}</button>}
      {["POSTED", "PAID"].includes(runValue.status) && <select id="fa" className="input w-52">{runValue.accounts.map(account => <option key={account.id} value={account.id}>{account.name}</option>)}</select>}
      {runValue.status === "POSTED" && !runValue.paid && <button className="btn" disabled={pending} onClick={() => run(() => payRunAction({ runId: runValue.id, financialAccountId: financialAccount() }))}>{t("payRun")}</button>}
      {["POSTED", "PAID"].includes(runValue.status) && !runValue.remitted && runValue.deductions > 0 && <button className="rounded-md border border-border px-4 py-2 text-sm" disabled={pending} onClick={() => run(() => remitAction({ runId: runValue.id, financialAccountId: financialAccount() }))}>{t("remitDeductions")}</button>}</div>}
    {runValue.flags.cancel && <div className="no-print flex gap-4 text-sm">{draft && <button className="underline" onClick={() => run(() => deleteRunAction(runValue.id), () => router.push("/dashboard/payroll"))}>{t("delete")}</button>}
      {runValue.status === "POSTED" && !runValue.paid && !runValue.remitted && <button className="underline" onClick={async () => { const description = await ask(t("description")); if (description !== null) run(() => reverseRunAction(runValue.id, description)); }}>{t("reverse")}</button>}</div>}{promptEl}</main>);
}
