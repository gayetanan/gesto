"use client";
import { useState } from "react";
import Link from "next/link";
import { useTranslator } from "@/i18n/provider";
import { saveWarehouse, setDefaultWarehouse, toggleWarehouse } from "@/actions/warehouses";
import { useRun, form, Modal, ErrorText, Badge, Table } from "@/components/ui";
type D = Awaited<ReturnType<typeof import("@/actions/warehouses").warehousesData>>;
/** Entèfas depo: lis, kreye/modifye, aktive/dezaktive. */
export default function Client({ d: data }: { d: D }) {
  const { translator: t, money } = useTranslator(); const { pending, err, setErr, run } = useRun(); const [editing, setM] = useState<null | Partial<D["rows"][number]>>(null);
  return (<main className="space-y-4 p-4 md:p-8"><div className="flex items-center gap-3"><h1 className="text-2xl font-semibold">{t("t_warehouses")}</h1>{data.canEdit && <button className="btn ml-auto" onClick={() => { setErr(""); setM({ branchId: data.branches[0]?.id }); }}>+ {t("new")}</button>}</div><ErrorText e={err} />
    <Table empty={t("none")} head={[t("branch"), t("warehouse"), t("address"), t("items"), t("units"), t("u_stock_value"), t("status"), ""]} rows={data.rows.map(warehouse => [warehouse.branch,
      <Link key="n" className="underline" href={`/dashboard/inventory?wh=${warehouse.id}`}>{warehouse.name}</Link>, warehouse.address, warehouse.items, warehouse.units, money(warehouse.value, data.currency),
      <span key="s" className="space-x-1">{warehouse.isDefault && <Badge tone="ok">{t("defaultLbl")}</Badge>}<Badge tone={warehouse.active ? undefined : "bad"}>{warehouse.active ? t("active") : "OFF"}</Badge></span>,
      data.canEdit ? <span key="a" className="space-x-3 whitespace-nowrap"><button className="underline" onClick={() => { setErr(""); setM(warehouse); }}>{t("edit")}</button>
        {warehouse.active && !warehouse.isDefault && <button className="underline" disabled={pending} onClick={() => run(() => setDefaultWarehouse(warehouse.id))}>{t("makeDefault")}</button>}
        {!warehouse.isDefault && <button className="underline" disabled={pending} onClick={() => run(() => toggleWarehouse(warehouse.id))}>{warehouse.active ? t("disable") : t("enable")}</button>}</span> : ""])} />
    <p className="text-xs text-sub">{t("warehousesNote")}</p>
    {editing && <Modal title={t("t_warehouses")} onClose={() => setM(null)}><form className="space-y-2" onSubmit={event => { const values = form(event); run(() => saveWarehouse({ ...values, id: editing.id, branchId: editing.id ? editing.branchId : values.branchId }), () => setM(null)); }}>
      <select name="branchId" className="input" defaultValue={editing.branchId} disabled={!!editing.id}>{data.branches.map(branch => <option key={branch.id} value={branch.id}>{branch.name}</option>)}</select>
      <input name="name" required minLength={2} defaultValue={editing.name} className="input" placeholder={t("warehouse")} /><input name="address" defaultValue={editing.address} className="input" placeholder={t("address")} />
      <ErrorText e={err} /><button className="btn w-full" disabled={pending}>{t("save")}</button></form></Modal>}</main>);
}
