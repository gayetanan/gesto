import { payslipData } from "@/actions/payroll";
import NoAccess from "@/components/no-access";
import PrintButton from "@/components/print-button";
import { getTranslate } from "@/i18n/server";
/** Fich pewòl enprimab pou yon anplwaye. */
export default async function Payslip({ params }: { params: Promise<{ id: string; lineId: string }> }) {
  const { id, lineId } = await params, { translate: t, money } = await getTranslate();
  try {
    const payslip = await payslipData(id, lineId), PayslipRow = ({ l: label, v: value, b: bold }: { l: string; v: string; b?: boolean }) => <div className={"flex justify-between py-1 " + (bold ? "border-t border-border font-semibold" : "")}><span>{label}</span><span>{value}</span></div>;
    return (<main className="flex flex-col items-center p-6"><div className="w-full max-w-xl space-y-3 rounded-lg border border-border bg-white p-6 text-black"><div className="flex justify-between"><h1 className="text-xl font-semibold">{payslip.business}</h1><span className="text-sm">{t("payslip")} · {payslip.period}</span></div>
      <div className="text-sm"><p className="font-medium">{payslip.name}</p><p className="text-sub">{t("code")}: {payslip.code} {payslip.position && `· ${payslip.position}`}</p></div>
      <div className="text-sm"><PayslipRow l={t("baseSalary")} v={money(payslip.base, payslip.currency)} /><PayslipRow l={t("allowances")} v={money(payslip.allowances)} /><PayslipRow l={`${t("deductionsT")} (${payslip.pct}%)`} v={`− ${money(payslip.deductions)}`} /><PayslipRow l={t("extraDeductions")} v={`− ${money(payslip.extra)}`} /><PayslipRow l={t("netPay")} v={money(payslip.net, payslip.currency)} b /></div></div><PrintButton /></main>);
  } catch (error: any) { return <NoAccess e={error} />; }
}
