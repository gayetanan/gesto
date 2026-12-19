"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslator } from "@/i18n/provider";
import { createRequisition, decideRequisition, convertRequisition } from "@/actions/requisitions";
import { useRun, form, Modal, ErrorText, Badge, Table, Select } from "@/components/ui";
type D = Awaited<ReturnType<typeof import("@/actions/requisitions").requisitionsData>>;
/** Entèfas demann acha: kreye, apwouve, konvèti an PO. */
export default function Client({ d: data }: { d: D }) {
  const { translator: t, date } = useTranslator(); const router = useRouter(); const { pending, err, setErr, run } = useRun(); const [open, setOpen] = useState(false); const [conv, setConv] = useState<string | null>(null); const [items, setItems] = useState([{ productId: "", qty: "1" }]);
  return (<main className="space-y-4 p-4 md:p-8"><div className="flex items-center gap-3"><h1 className="text-2xl font-semibold">{t("t_requisitions")}</h1>{data.flags.create && <button className="btn ml-auto" onClick={() => { setErr(""); setOpen(true); }}>+ {t("new")}</button>}</div><ErrorText e={err} />
    <Table empty={t("none")} head={["#", t("date"), t("nav_inventory"), t("requestedItems"), t("status"), ""]} rows={data.rows.map(row => [row.number, date(row.date), row.warehouse, row.items.map(i => `${i.name} ×${i.qty}`).join(", ") + (row.description ? ` — ${row.description}` : ""), <Badge key="s" tone={row.status === "APPROVED" || row.status === "CONVERTED" ? "ok" : row.status === "REJECTED" ? "bad" : "warn"}>{t("st_" + row.status)}</Badge>,
      <span key="a" className="space-x-3 whitespace-nowrap">{row.status === "OPEN" && data.flags.approve && <><button className="underline" disabled={pending} onClick={() => run(() => decideRequisition(row.id, true))}>{t("approve")}</button><button className="underline" disabled={pending} onClick={() => run(() => decideRequisition(row.id, false))}>{t("reject")}</button></>}
        {row.status === "APPROVED" && data.flags.create && <button className="underline" onClick={() => { setErr(""); setConv(row.id); }}>{t("convertToPo")}</button>}{row.orderId && <Link className="underline" href={`/dashboard/purchasing/${row.orderId}`}>PO</Link>}</span>])} />
    {open && <Modal title={t("t_requisitions")} onClose={() => setOpen(false)}><form className="space-y-2" onSubmit={event => { const values = form(event); run(() => createRequisition({ warehouseId: values.warehouseId, description: values.description, items: items.filter(i => i.productId).map(i => ({ productId: i.productId, qty: Number(i.qty) })) }), () => { setOpen(false); setItems([{ productId: "", qty: "1" }]); }); }}>
      <Select name="warehouseId" required items={data.warehouses} /><input name="description" className="input" placeholder={t("description")} />
      {items.map((it, i) => <div key={i} className="flex gap-2"><select className="input" value={it.productId} onChange={event => setItems(lines => lines.map((line, j) => j === i ? { ...line, productId: event.target.value } : line))}><option value="">{t("nav_inventory")}…</option>{data.products.map(product => <option key={product.id} value={product.id}>{product.name} ({product.sku})</option>)}</select>
        <input type="number" min="0" step="any" className="input w-24" value={it.qty} onChange={event => setItems(lines => lines.map((line, j) => j === i ? { ...line, qty: event.target.value } : line))} /><button type="button" onClick={() => setItems(lines => lines.filter((_, j) => j !== i))}>✕</button></div>)}
      <button type="button" className="text-sm underline" onClick={() => setItems(lines => [...lines, { productId: "", qty: "1" }])}>{t("addLine")}</button><ErrorText e={err} /><button className="btn w-full" disabled={pending}>{t("save")}</button></form></Modal>}
    {conv && <Modal title={t("convertToPo")} onClose={() => setConv(null)}><form className="space-y-2" onSubmit={event => { const values = form(event); run(() => convertRequisition({ id: conv, ...values }), created => router.push(`/dashboard/purchasing/${created.id}`)); }}>
      <Select name="supplierId" required items={data.suppliers} placeholder={t("nav_suppliers")} /><div className="grid grid-cols-2 gap-2"><select name="currency" className="input" defaultValue={data.primary}>{data.currencies.map(currency => <option key={currency}>{currency}</option>)}</select><select name="paymentType" className="input"><option value="CREDIT">{t("u_credit")}</option><option value="CASH">{t("u_cash")}</option></select></div>
      <label className="block text-xs">{t("dueDate")}<input name="dueDate" type="date" className="input" /></label><ErrorText e={err} /><button className="btn w-full" disabled={pending}>{t("create")}</button></form></Modal>}</main>);
}
