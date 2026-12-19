"use client";
import TaxSection from "./tax-section";
import { useState } from "react";
import { useTranslator } from "@/i18n/provider";
import { updateBusiness, addCurrencyAction, uploadLogo } from "@/actions/settings";
import { useRun, form, ErrorText } from "@/components/ui";
type D = Awaited<ReturnType<typeof import("@/actions/settings").settingsData>>;
/** Entèfas paramèt antrepriz: enfòmasyon, logo, fizo orè, deviz. */
export default function Client({ d: data }: { d: D }) {
  const { translator: t } = useTranslator(); const saveRun = useRun(), currencyRun = useRun(), logoRun = useRun(), [ok, setOk] = useState(""), [code, setCode] = useState("");
  const zones = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [data.timezone]; const readOnly = !data.canEdit;
  return (<main className="max-w-3xl space-y-5 p-4 md:p-8"><h1 className="text-2xl font-semibold">{t("t_settings")}</h1>
    <form className="card space-y-3" onSubmit={event => { const values = form(event); saveRun.run(() => updateBusiness(values), () => setOk(t("saved"))); }}><div className="grid gap-2 md:grid-cols-2">
      <label className="text-xs">{t("businessName")}<input name="name" required defaultValue={data.name} readOnly={readOnly} className="input" /></label><label className="text-xs">{t("category")}<input name="category" defaultValue={data.category} readOnly={readOnly} className="input" /></label>
      <label className="text-xs">{t("email")}<input name="email" type="email" defaultValue={data.email} readOnly={readOnly} className="input" /></label><label className="text-xs">{t("phoneOpt")}<input name="phone" defaultValue={data.phone} readOnly={readOnly} className="input" /></label>
      <label className="text-xs">{t("address")}<input name="address" defaultValue={data.address} readOnly={readOnly} className="input" /></label><label className="text-xs">{t("country")}<input name="country" defaultValue={data.country} readOnly={readOnly} className="input" /></label>
      <label className="text-xs">{t("taxId")}<input name="taxId" defaultValue={data.taxId} readOnly={readOnly} className="input" /></label>
      <label className="text-xs">{t("timezone")}<select name="timezone" defaultValue={data.timezone} disabled={readOnly} className="input">{zones.map(zone => <option key={zone}>{zone}</option>)}</select></label>
      <label className="text-xs">{t("primaryCurrency")}<select name="primaryCurrency" defaultValue={data.primaryCurrency} disabled={readOnly || data.entries > 0} className="input">{data.currencies.map(currency => <option key={currency.code} value={currency.code}>{currency.code} – {currency.name}</option>)}</select></label>
      <label className="text-xs">{t("reportingMode")}<select name="reportingMode" defaultValue={data.reportingMode} disabled={readOnly} className="input"><option value="HOME">{t("consolidated")}</option><option value="SPLIT">{t("splitByCur")}</option></select></label></div>
      <label className="text-xs">{t("description")}<textarea name="description" rows={2} defaultValue={data.description} readOnly={readOnly} className="input" /></label>
      {data.entries > 0 && <p className="text-xs text-sub">{t("primaryLocked")}</p>}{data.entries > 0 && <input type="hidden" name="primaryCurrency" value={data.primaryCurrency} />}<ErrorText e={saveRun.err} />{data.canEdit && <button className="btn" disabled={saveRun.pending}>{t("save")}</button>}{ok && <span className="ml-2 text-green-700">{ok}</span>}</form>
    <section className="card space-y-2"><h2 className="font-semibold">{t("logo")}</h2>{data.hasLogo && /* eslint-disable-next-line @next/next/no-img-element */ <img src={`/api/business-logo/${data.id}`} alt="" className="h-16 object-contain" />}
      {data.canEdit && <input type="file" accept="image/png,image/jpeg,image/webp" disabled={logoRun.pending} onChange={async event => { const file = event.target.files?.[0]; if (!file) return; const formData = new FormData(); formData.set("file", file); logoRun.run(() => uploadLogo(formData)); event.target.value = ""; }} />}<ErrorText e={logoRun.err} /></section>
    <section className="card space-y-2"><h2 className="font-semibold">{t("supportedCurrencies")}</h2><p className="text-sm">{data.currencies.map(currency => currency.code).join(" · ")}</p>
      {data.canEdit && <form className="flex gap-2" onSubmit={event => { event.preventDefault(); currencyRun.run(() => addCurrencyAction(code), () => setCode("")); }}><input className="input w-64" maxLength={3} placeholder={t("addCurrency")} value={code} onChange={event => setCode(event.target.value.toUpperCase())} /><button className="btn" disabled={currencyRun.pending || code.length !== 3}>{t("create")}</button></form>}<ErrorText e={currencyRun.err} /></section>
    <TaxSection tax={data.tax} canEdit={data.canEdit} /></main>);
}
