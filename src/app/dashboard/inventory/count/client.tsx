"use client";
import { Table as STable, TableHeader as THead, TableBody as TBody, TableRow as TR, TableHead as TH, TableCell as TD } from "@/components/shadcn/table";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslator } from "@/i18n/provider";
import { submitStockCount } from "@/actions/inventory";
import { useRun, ErrorText } from "@/components/ui";
type D = Awaited<ReturnType<typeof import("@/actions/inventory").countSheet>>;
/** Physical inventory: print the sheet, type the counted quantities, post the variances. */
export default function Client({ d: data }: { d: D }) {
  const { translator: t, money } = useTranslator(); const router = useRouter(); const { pending, err, run } = useRun(); const [query, setQ] = useState(""); const [counted, setCounted] = useState<Record<string, string>>({}); const [note, setNote] = useState(""); const [done, setDone] = useState("");
  const rows = useMemo(() => data.rows.filter(row => !query || (row.name + row.sku + row.barcode + row.category).toLowerCase().includes(query.toLowerCase())), [data.rows, query]);
  const diffs = data.rows.filter(row => counted[row.id] !== undefined && counted[row.id] !== "" && Number(counted[row.id]) !== row.system).map(row => ({ r: row, delta: Number(counted[row.id]) - row.system }));
  const value = diffs.reduce((total, diff) => total + diff.delta * diff.r.avgCost, 0);
  return (<main className="space-y-4 p-4 md:p-8"><div className="no-print flex flex-wrap items-center gap-3"><Link href={`/dashboard/inventory?wh=${data.warehouseId}`} className="text-sm text-sub underline">← {t("u_inventory")}</Link><h1 className="text-2xl font-semibold">{t("t_stock_count")}</h1>
      <select aria-label={t("warehouse")} className="input w-auto" value={data.warehouseId} onChange={event => router.push(`/dashboard/inventory/count?wh=${event.target.value}`)}>{data.warehouses.map(warehouse => <option key={warehouse.id} value={warehouse.id}>{warehouse.name}</option>)}</select>
      <button className="rounded-md border border-border px-4 py-2 text-sm" onClick={() => window.print()}>{t("sc_printSheet")}</button></div>
    <p className="no-print text-sm text-sub">{t("sc_hint")}</p>
    <input className="no-print input max-w-sm" placeholder={t("u_search_name_sku_barcode")} value={query} onChange={event => setQ(event.target.value)} />
    <div className="card overflow-x-auto p-0"><STable className="w-full text-sm"><THead><TR><TH className="p-3">{t("u_products")}</TH><TH className="p-3">SKU</TH><TH className="p-3">{t("u_category")}</TH><TH className="p-3 text-right">{t("sc_system")}</TH><TH className="p-3">{t("sc_counted")}</TH><TH className="p-3 text-right">{t("sc_diff")}</TH></TR></THead>
      <TBody>{rows.map(row => { const countedValue = counted[row.id] ?? "", difference = countedValue === "" ? null : Number(countedValue) - row.system; return <TR key={row.id} className="border-t border-border"><TD className="p-3">{row.name}</TD><TD className="p-3">{row.sku}</TD><TD className="p-3">{row.category}</TD><TD className="p-3 text-right">{row.system} {row.unit}</TD>
        <TD className="p-3"><input type="number" min={0} step="any" inputMode="decimal" className="input w-28" value={countedValue} onChange={event => setCounted({ ...counted, [row.id]: event.target.value })} /></TD>
        <TD className={"p-3 text-right font-medium " + (difference ? (difference < 0 ? "text-red-600" : "text-green-700") : "")}>{difference === null ? "" : (difference > 0 ? "+" : "") + difference}</TD></TR>; })}</TBody></STable></div>
    <div className="no-print card space-y-2"><p className="text-sm">{t("sc_summary")}: <b>{diffs.length}</b> · {t("value")}: <b>{money(value)}</b></p>
      <input className="input" placeholder={t("ap_note")} value={note} onChange={event => setNote(event.target.value)} /><ErrorText e={err} />{done && <p className="text-sm text-green-700">{done}</p>}
      {data.canPost && <button className="btn" disabled={pending || !diffs.length} onClick={() => run(() => submitStockCount({ warehouseId: data.warehouseId, note, lines: diffs.map(diff => ({ productId: diff.r.id, counted: Number(counted[diff.r.id]), systemQty: diff.r.system })) }), result => { setDone(`✓ ${result.adjusted} · ${money(result.value)}`); setCounted({}); })}>{t("sc_post")}</button>}</div></main>);
}
