"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslator } from "@/i18n/provider";
import { saveEmployee, createRunAction } from "@/actions/payroll";
import { useRun, form, Modal, ErrorText, Badge, Table } from "@/components/ui";
type D = Awaited<ReturnType<typeof import("@/actions/payroll").payrollData>>;
/** Entèfas pewòl: anplwaye ak pewòl pa peryòd. */
export default function Client({ d: data }: { d: D }) {
  const { translator: t, money, date } = useTranslator(); const router = useRouter(); const { pending, err, setErr, run } = useRun();
  const [employeeValue, setEmp] = useState<null | Partial<D["employees"][number]>>(null); const [period, setPeriod] = useState(new Date().toISOString().slice(0, 7));
  return (<main className="space-y-5 p-4 md:p-8"><h1 className="text-2xl font-semibold">{t("t_payroll")}</h1><p className="text-xs text-sub">{t("payrollNote")}</p><ErrorText e={err} />
    <div className="flex items-center gap-3"><h2 className="font-semibold">{t("employees")}</h2>{data.flags.create && <button className="btn ml-auto" onClick={() => { setErr(""); setEmp({}); }}>+ {t("new")}</button>}</div>
    <Table empty={t("none")} head={[t("code"), t("fullName"), t("position"), t("branch"), t("hireDate"), t("baseSalary"), t("deductionPct"), t("status"), ""]} rows={data.employees.map(employee => [employee.code, employee.name, employee.position, employee.branch || "–", date(employee.hire), money(employee.base, data.primary), employee.pct, <Badge key="s" tone={employee.active ? "ok" : "bad"}>{employee.active ? t("active") : "OFF"}</Badge>,
      data.flags.update ? <button key="e" className="underline" onClick={() => { setErr(""); setEmp(employee); }}>{t("edit")}</button> : ""])} />
    <div className="flex flex-wrap items-center gap-3"><h2 className="font-semibold">{t("nav_payroll")}</h2>
      {data.flags.create && <><input type="month" className="input w-44" value={period} onChange={event => setPeriod(event.target.value)} /><button className="rounded-md border border-border px-4 py-2 text-sm" disabled={pending} onClick={() => run(() => createRunAction(period), created => router.push(`/dashboard/payroll/${created.id}`))}>{t("newRun")}</button></>}</div>
    <Table empty={t("none")} head={[t("period"), t("status"), t("gross"), t("deductionsT"), t("netPay")]} rows={data.runs.map(run => [<Link key="p" className="underline" href={`/dashboard/payroll/${run.id}`}>{run.period}</Link>, <Badge key="s" tone={run.status === "PAID" ? "ok" : run.status === "REVERSED" ? "bad" : "warn"}>{t("st_" + run.status)}</Badge>, money(run.gross, data.primary), money(run.deductions), money(run.net)])} />
    {employeeValue && <Modal title={t("employees")} onClose={() => setEmp(null)}><form className="space-y-2" onSubmit={event => { const values = form(event); run(() => saveEmployee({ ...values, id: employeeValue.id, active: values.active === "on" }), () => setEmp(null)); }}>
      <div className="grid grid-cols-2 gap-2"><input name="code" required defaultValue={employeeValue.code} className="input" placeholder={t("code")} /><input name="name" required defaultValue={employeeValue.name} className="input" placeholder={t("fullName")} /></div>
      <div className="grid grid-cols-2 gap-2"><input name="position" defaultValue={employeeValue.position} className="input" placeholder={t("position")} /><select name="branchId" defaultValue={employeeValue.branchId ?? ""} className="input"><option value="">{t("allBranches")}</option>{data.branches.map(branch => <option key={branch.id} value={branch.id}>{branch.name}</option>)}</select></div>
      <div className="grid grid-cols-3 gap-2"><label className="text-xs">{t("hireDate")}<input name="hireDate" type="date" required defaultValue={employeeValue.hire} className="input" /></label><label className="text-xs">{t("baseSalary")}<input name="baseSalary" type="number" step="any" min="0" required defaultValue={employeeValue.base} className="input" /></label><label className="text-xs">{t("deductionPct")}<input name="deductionPct" type="number" step="any" min="0" max="100" defaultValue={employeeValue.pct ?? 0} className="input" /></label></div>
      <div className="grid grid-cols-2 gap-2"><input name="email" type="email" defaultValue={employeeValue.email} className="input" placeholder={t("email")} /><input name="phone" defaultValue={employeeValue.phone} className="input" placeholder={t("phoneOpt")} /></div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={employeeValue.active ?? true} /> {t("active")}</label><ErrorText e={err} /><button className="btn w-full" disabled={pending}>{t("save")}</button></form></Modal>}
  </main>);
}
