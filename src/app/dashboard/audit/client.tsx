"use client";
import { errorMessage } from "@/lib/action-errors";
import { useState } from "react";
import { useTranslator } from "@/i18n/provider";
import { auditQuery } from "@/actions/audit";
import { ErrorText, Table } from "@/components/ui";
type First = Extract<Awaited<ReturnType<typeof auditQuery>>, { ok: true }>["data"];
/** Entèfas jounal odit la ak filtè ak paj. */
export default function Client({ first }: { first: First }) {
  const { translator: t } = useTranslator(); const [filters, setF] = useState({ q: "", from: "", to: "" }); const [rows, setRows] = useState(first.rows); const [next, setNext] = useState(first.next); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function load(more: boolean) { setBusy(true); const result = await auditQuery({ ...filters, cursor: more ? next ?? undefined : undefined }); setBusy(false); if (!result.ok) return setErr(errorMessage(result, t)); setErr(""); setRows(more ? [...rows, ...result.data.rows] : result.data.rows); setNext(result.data.next); }
  return (<main className="space-y-4 p-4 md:p-8"><h1 className="text-2xl font-semibold">{t("t_audit")}</h1>
    <div className="flex flex-wrap items-end gap-2"><input className="input max-w-xs" placeholder={`${t("auditAction")} / ${t("auditEntity")}`} value={filters.q} onChange={event => setF({ ...filters, q: event.target.value })} /><label className="text-xs">{t("fromDate")}<input type="date" className="input" value={filters.from} onChange={event => setF({ ...filters, from: event.target.value })} /></label><label className="text-xs">{t("toDate")}<input type="date" className="input" value={filters.to} onChange={event => setF({ ...filters, to: event.target.value })} /></label><button className="btn" disabled={busy} onClick={() => load(false)}>{t("search")}</button></div><ErrorText e={err} />
    <Table empty={t("none")} head={[t("date"), t("auditUser"), t("auditAction"), t("auditEntity"), t("auditDetails")]} rows={rows.map(row => [row.date, row.user, <code key="a">{row.action}</code>, `${row.entity} ${row.entityId.slice(0, 8)}`, <span key="d" className="break-all text-xs text-sub">{row.reason && `“${row.reason}” `}{row.details}</span>])} />
    {next && <button className="rounded-md border border-border px-4 py-2 text-sm" disabled={busy} onClick={() => load(true)}>{t("loadMore")}</button>}</main>);
}
