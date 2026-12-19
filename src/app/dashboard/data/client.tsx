"use client";
import { useState } from "react";
import { useTranslator } from "@/i18n/provider";
import { importCsv } from "@/actions/data";
import { useRun, ErrorText } from "@/components/ui";
type Meta = Awaited<ReturnType<typeof import("@/actions/data").dataMeta>>;
/** Entèfas enpòte/ekspòte done. */
export default function Client({ meta }: { meta: Meta }) {
  const { translator: t } = useTranslator(); const { pending, err, run } = useRun(); const imp = meta.entities.filter(entity => entity.canImport);
  const [entity, setEntity] = useState(imp[0]?.key ?? ""); const [csv, setCsv] = useState(""); const [fname, setFname] = useState(""); const [res, setRes] = useState<{ created: number; updated: number; errors: { row: number; message: string }[] } | null>(null);
  const downloadTemplate = () => { const link = document.createElement("a"); link.href = URL.createObjectURL(new Blob([meta.templates[entity].join(",") + "\n"], { type: "text/csv" })); link.download = `${entity}-template.csv`; link.click(); };
  return (<main className="max-w-3xl space-y-6 p-4 md:p-8"><h1 className="text-2xl font-semibold">{t("t_data")}</h1>
    <section className="card space-y-2"><h2 className="font-semibold">{t("export")}</h2>{meta.entities.filter(entity => entity.canExport).map(entity => <div key={entity.key} className="flex items-center gap-3 text-sm"><span className="w-28 capitalize">{entity.key}</span>
      <a className="underline" href={`/api/export/${entity.key}`}>{t("exportCsv")}</a><a className="underline" href={`/api/export/${entity.key}?format=xlsx`}>{t("exportXlsx")}</a></div>)}
      <p className="text-xs text-sub">{t("u_pdf")} {t("print")} {t("u_pdf_reports_receipts_invoices")}</p></section>
    {imp.length > 0 && <section className="card space-y-3"><h2 className="font-semibold">{t("import")} {t("u_csv")}</h2>
      <div className="flex flex-wrap items-center gap-2"><select className="input w-44" value={entity} onChange={event => { setEntity(event.target.value); setRes(null); }}>{imp.map(entity => <option key={entity.key} value={entity.key}>{entity.key}</option>)}</select><button className="underline text-sm" onClick={downloadTemplate}>{t("template")}</button></div>
      <input type="file" accept=".csv,text/csv" onChange={async event => { const file = event.target.files?.[0]; if (file) { setFname(file.name); setCsv(await file.text()); setRes(null); } }} />
      <button className="btn" disabled={pending || !csv} onClick={() => run(() => importCsv({ entity, csv }), importResult => setRes(importResult))}>{t("importNow")} {fname && `(${fname})`}</button><ErrorText e={err} />
      {res && (res.errors.length ? <div className="text-sm text-red-600"><p className="font-medium">{t("u_nothing_was_imported_fix_these_r")}</p><ul className="list-disc pl-5">{res.errors.map(error => <li key={error.row}>{t("u_row")} {error.row}: {error.message}</li>)}</ul></div> : <p className="text-sm text-green-700">✓ +{res.created} / ↻ {res.updated}</p>)}</section>}</main>);
}
