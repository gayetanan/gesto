"use client";
import { errorMessage } from "@/lib/action-errors";
import { useState } from "react";
import Link from "next/link";
import { useTranslator } from "@/i18n/provider";
import { stockHistory } from "@/actions/stockhistory";
import { ErrorText, Badge, Table } from "@/components/ui";
type Meta = Awaited<ReturnType<typeof import("@/actions/stockhistory").historyMeta>>;
type First = Extract<Awaited<ReturnType<typeof stockHistory>>, { ok: true }>["data"];
const TYPES = ["IN", "OUT", "ADJUST"], ORIGINS = ["SALE", "SERVICE", "PURCHASE", "PURCHASE_RETURN", "RETURN", "TRANSFER", "MANUAL", "ADJUSTMENT", "OPENING"];
/** Entèfas istorik mouvman stock ak filtè. */
export default function Client({ meta, first, initial }: { meta: Meta; first: First; initial: { productId: string; warehouseId: string } }) {
  const { translator: t, money } = useTranslator(); const [filters, setF] = useState({ ...initial, type: "", origin: "", from: "", to: "" }); const [rows, setRows] = useState(first.rows); const [next, setNext] = useState(first.next); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function load(more: boolean) { setBusy(true); const result = await stockHistory({ ...Object.fromEntries(Object.entries(filters).filter(([, value]) => value)), cursor: more ? next ?? undefined : undefined }); setBusy(false);
    if (!result.ok) return setErr(errorMessage(result, t)); setErr(""); setRows(more ? [...rows, ...result.data.rows] : result.data.rows); setNext(result.data.next); }
  const FilterSelect = ({ k: field, items, all }: { k: keyof typeof filters; items: { id: string; name: string }[]; all: string }) => <select className="input w-auto max-w-64" value={filters[field]} onChange={event => setF({ ...filters, [field]: event.target.value })}><option value="">{all}</option>{items.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}</select>;
  return (<main className="space-y-4 p-4 md:p-8"><div className="flex flex-wrap items-center gap-3"><Link href="/dashboard/inventory" className="text-sm text-sub underline">← {t("u_inventory")}</Link><h1 className="text-2xl font-semibold">{t("t_stock_history")}</h1>
      {meta.canExport && <span className="ml-auto space-x-3 text-sm"><a className="underline" href="/api/export/movements">{t("exportCsv")}</a><a className="underline" href="/api/export/movements?format=xlsx">{t("exportXlsx")}</a></span>}</div>
    <div className="flex flex-wrap items-end gap-2"><FilterSelect k="productId" items={meta.products} all={t("allProducts")} /><FilterSelect k="warehouseId" items={meta.warehouses} all={t("allWarehouses")} />
      <FilterSelect k="type" items={TYPES.map(type => ({ id: type, name: t("mv_" + type) }))} all={t("mv_type")} /><FilterSelect k="origin" items={ORIGINS.map(origin => ({ id: origin, name: t("org_" + origin) }))} all={t("mv_origin")} />
      <label className="text-xs">{t("fromDate")}<input type="date" className="input" value={filters.from} onChange={event => setF({ ...filters, from: event.target.value })} /></label><label className="text-xs">{t("toDate")}<input type="date" className="input" value={filters.to} onChange={event => setF({ ...filters, to: event.target.value })} /></label>
      <button className="btn" disabled={busy} onClick={() => load(false)}>{t("search")}</button></div><ErrorText e={err} />
    <Table empty={t("none")} head={[t("date"), t("u_products"), t("warehouse"), t("mv_type"), t("mv_origin"), t("u_quantity"), t("unitCost"), t("value"), t("auditUser")]} rows={rows.map(row => [row.date, row.product, row.warehouse,
      <Badge key="t" tone={row.qty > 0 ? "ok" : row.qty < 0 ? "bad" : undefined}>{t("mv_" + row.type)}</Badge>, row.link ? <Link key="o" className="underline" href={row.link}>{t("org_" + row.origin)}</Link> : t("org_" + row.origin),
      <b key="q" className={row.qty < 0 ? "text-red-600" : "text-green-700"}>{row.qty > 0 ? "+" : ""}{row.qty}</b>, money(row.unitCost), money(row.value, meta.currency), row.user])} />
    {next && <button className="rounded-md border border-border px-4 py-2 text-sm" disabled={busy} onClick={() => load(true)}>{t("loadMore")}</button>}</main>);
}
