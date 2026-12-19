"use client";
import { useState } from "react";
import { useTranslator } from "@/i18n/provider";
import { saveTaxSettings } from "@/actions/settings";
import { useRun, ErrorText } from "@/components/ui";
import type { TaxSettings } from "@/lib/tax";
/** Seksyon paramèt taks sou vant (aktive, to, non). */
export default function TaxSection({ tax, canEdit }: { tax: TaxSettings; canEdit: boolean }) {
  const { translator: t } = useTranslator(); const { pending, err, run } = useRun(); const [values, setV] = useState(tax); const [ok, setOk] = useState(false);
  return (<section className="card space-y-2"><h2 className="font-semibold">{t("tax_title")}</h2><p className="text-xs text-sub">{t("tax_hint")}</p>
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" disabled={!canEdit} checked={values.enabled} onChange={event => setV({ ...values, enabled: event.target.checked })} />{t("tax_enabled")}</label>
    <div className="flex flex-wrap gap-2"><label className="text-xs">{t("tax_name")}<input className="input w-32" disabled={!canEdit} maxLength={20} value={values.name} onChange={event => setV({ ...values, name: event.target.value })} /></label>
      <label className="text-xs">{t("tax_rate")} (%)<input type="number" min={0} max={100} step="any" className="input w-28" disabled={!canEdit} value={values.rate} onChange={event => setV({ ...values, rate: Number(event.target.value) || 0 })} /></label></div>
    <ErrorText e={err} />{canEdit && <button className="btn" disabled={pending} onClick={() => { setOk(false); run(() => saveTaxSettings(values), () => setOk(true)); }}>{t("save")}</button>}{ok && <span className="ml-2 text-green-700">{t("saved")}</span>}</section>);
}
