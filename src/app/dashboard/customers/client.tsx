"use client";
import { useState } from "react";
import Link from "next/link";
import { useTranslator } from "@/i18n/provider";
import { saveCustomer, customerOrders } from "@/actions/parties";
import { useRun, form, Modal, ErrorText, Badge, Table } from "@/components/ui";
type D = Awaited<ReturnType<typeof import("@/actions/parties").customersData>>;
type History = Awaited<ReturnType<typeof customerOrders>>;
/** Entèfas kliyan: lis, rechèch, kreye/modifye, istorik kòmand. */
export default function Client({ d: data }: { d: D }) {
  const { translator: t, money, date } = useTranslator(); const { pending, err, setErr, run } = useRun(); const [query, setQ] = useState(""); const [editing, setM] = useState<null | Partial<D["rows"][number]>>(null); const [history, setH] = useState<null | { name: string; rows: History }>(null);
  const rows = data.rows.filter(row => !query || (row.name + row.email + row.phone).toLowerCase().includes(query.toLowerCase()));
  return (<main className="space-y-4 p-4 md:p-8"><div className="flex flex-wrap items-center gap-3"><h1 className="text-2xl font-semibold">{t("t_customers")}</h1><input className="input max-w-xs" placeholder={t("search")} value={query} onChange={event => setQ(event.target.value)} />{data.flags.create && <button className="btn ml-auto" onClick={() => { setErr(""); setM({}); }}>+ {t("new")}</button>}</div>
    <Table empty={t("none")} head={[t("fullName"), t("email"), t("phoneOpt"), t("customerType"), t("orders"), t("total"), t("outstanding"), ""]} rows={rows.map(row => [row.name, row.email, row.phone, row.type, row.orders, money(row.total, data.currency), <b key="b" className={row.balance > 0 ? "text-red-600" : ""}>{money(row.balance)}</b>,
      <span key="a" className="space-x-3 whitespace-nowrap"><button className="underline" onClick={async () => setH({ name: row.name, rows: await customerOrders(row.id) })}>{t("viewHistory")}</button>{data.flags.update && <button className="underline" onClick={() => { setErr(""); setM(row); }}>{t("edit")}</button>}</span>])} />
    {editing && <Modal title={t("t_customers")} onClose={() => setM(null)}><form className="space-y-2" onSubmit={event => { const values = form(event); run(() => saveCustomer({ ...values, id: editing.id }), () => setM(null)); }}><input name="name" required defaultValue={editing.name} className="input" placeholder={t("fullName")} /><div className="grid grid-cols-2 gap-2"><input name="email" type="email" defaultValue={editing.email} className="input" placeholder={t("email")} /><input name="phone" defaultValue={editing.phone} className="input" placeholder={t("phoneOpt")} /></div>
      <input name="address" defaultValue={editing.address} className="input" placeholder={t("address")} /><input name="type" defaultValue={editing.type ?? "RETAIL"} className="input" placeholder={t("customerType")} /><ErrorText e={err} /><button className="btn w-full" disabled={pending}>{t("save")}</button></form></Modal>}
    {history && <Modal title={`${t("history")} – ${history.name}`} onClose={() => setH(null)}><ul className="divide-y divide-border text-sm">{history.rows.map(order => <li key={order.id} className="flex items-center gap-3 py-2"><Link className="underline" href={`/dashboard/pos/receipt/${order.id}`}>{order.number}</Link><span className="text-sub">{date(order.date)}</span><span className="ml-auto">{money(order.total, order.currency)}</span><Badge tone={order.status === "PAID" ? "ok" : "warn"}>{t("st_" + order.status)}</Badge></li>)}{history.rows.length === 0 && <li className="py-2 text-sub">{t("none")}</li>}</ul></Modal>}</main>);
}
