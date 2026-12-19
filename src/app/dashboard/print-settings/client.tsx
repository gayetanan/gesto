"use client";
import { useState } from "react";
import { useTranslator } from "@/i18n/provider";
import { saveMyPrintPrefs, resetMyPrintPrefs, saveBusinessDocDefaults } from "@/actions/documents";
import { useRun, ErrorText } from "@/components/ui";
type D = Awaited<ReturnType<typeof import("@/actions/documents").printSettingsData>>;
type PrintPrefs = D["defaults"];
const BOOLS = ["autoPrint", "showLogo", "showCustomerEmail", "showCashierName", "showPaymentHistory"] as const;

/** Chan preferans enpresyon (tip dokiman, fòma papye…) pataje ant de fòm yo. */
function PrefFields({ v: values, set, t: translate }: { v: Partial<PrintPrefs>; set: (patch: Partial<PrintPrefs>) => void; t: (key: string) => string }) {
  return (<div className="grid gap-3 md:grid-cols-2">
    <label className="text-sm">{translate("pp_documentType")}<select className="input mt-1" value={values.documentType} onChange={event => set({ documentType: event.target.value as PrintPrefs["documentType"] })}><option value="RECEIPT">{translate("inv_receipt80")}</option><option value="INVOICE">{translate("inv_letter")}</option></select></label>
    <label className="text-sm">{translate("pp_paperSize")}<select className="input mt-1" value={values.paperSize} onChange={event => set({ paperSize: event.target.value as PrintPrefs["paperSize"] })}><option value="80mm">80 mm</option><option value="58mm">58 mm</option><option value="LETTER">Letter 8.5 × 11</option></select></label>
    <label className="text-sm">{translate("pp_defaultPrinter")}<input className="input mt-1" value={values.defaultPrinter ?? ""} onChange={event => set({ defaultPrinter: event.target.value })} /></label>
    <label className="text-sm md:col-span-2">{translate("pp_receiptFooter")}<input className="input mt-1" maxLength={200} value={values.receiptFooter ?? ""} onChange={event => set({ receiptFooter: event.target.value })} /></label>
    <div className="flex flex-wrap gap-4 text-sm md:col-span-2">{BOOLS.map(bool => <label key={bool} className="flex items-center gap-2"><input type="checkbox" checked={!!values[bool]} onChange={event => set({ [bool]: event.target.checked } as Partial<PrintPrefs>)} />{translate("pp_" + bool)}</label>)}</div></div>);
}
/** Entèfas preferans enpresyon: pa m ak pa defo antrepriz la. */
export default function Client({ d: data }: { d: D }) {
  const { translator: t } = useTranslator(); const personalRun = useRun(), defaultsRun = useRun(); const [ok, setOk] = useState("");
  const [mine, setMine] = useState<Partial<PrintPrefs>>({ ...data.defaults, ...(data.mine as Partial<PrintPrefs>) }); const [def, setDef] = useState<PrintPrefs>(data.defaults);
  return (<main className="max-w-3xl space-y-5 p-4 md:p-8"><h1 className="text-2xl font-semibold">{t("t_printing")}</h1>{ok && <p className="text-sm text-green-700">{ok}</p>}
    <section className="card space-y-3"><h2 className="font-semibold">{t("pp_mine")}</h2><p className="text-xs text-sub">{t("pp_mineHint")}</p>
      <PrefFields v={mine} set={patch => setMine(prefs => ({ ...prefs, ...patch }))} t={t} /><p className="text-xs text-sub">{t("pp_printerHint")}</p><ErrorText e={personalRun.err} />
      <div className="flex gap-3"><button className="btn" disabled={personalRun.pending} onClick={() => personalRun.run(() => saveMyPrintPrefs(mine), () => setOk(t("saved")))}>{t("save")}</button>
        <button className="text-sm underline" disabled={personalRun.pending} onClick={() => personalRun.run(resetMyPrintPrefs, () => { setMine(data.defaults); setOk(t("saved")); })}>{t("pp_useDefaults")}</button></div></section>
    {data.canEditDefaults && <section className="card space-y-3"><h2 className="font-semibold">{t("pp_business")}</h2>
      <PrefFields v={def} set={patch => setDef(previous => ({ ...previous, ...patch }))} t={t} />
      <div className="grid gap-3 md:grid-cols-2"><label className="text-sm">{t("pp_dueDays")}<input type="number" min={0} max={365} className="input mt-1" value={def.dueDays} onChange={event => setDef({ ...def, dueDays: Number(event.target.value) || 0 })} /></label>
        <label className="text-sm">{t("pp_signatureLabel")}<input className="input mt-1" maxLength={60} value={def.signatureLabel} onChange={event => setDef({ ...def, signatureLabel: event.target.value })} /></label>
        <label className="text-sm md:col-span-2">{t("pp_invoiceNotes")}<textarea className="input mt-1" rows={2} maxLength={500} value={def.invoiceNotes} onChange={event => setDef({ ...def, invoiceNotes: event.target.value })} /></label>
        <label className="text-sm md:col-span-2">{t("inv_terms")}<textarea className="input mt-1" rows={3} maxLength={1000} value={def.invoiceTerms} onChange={event => setDef({ ...def, invoiceTerms: event.target.value })} /></label></div>
      <ErrorText e={defaultsRun.err} /><button className="btn" disabled={defaultsRun.pending} onClick={() => defaultsRun.run(() => saveBusinessDocDefaults(def), () => setOk(t("saved")))}>{t("save")}</button></section>}
  </main>);
}
