"use client";
import { useState } from "react";
import Link from "next/link";
import { useTranslator } from "@/i18n/provider";
import { createService } from "@/actions/services";
import { useRun, Modal, ErrorText, Badge, Table } from "@/components/ui";

type List = Awaited<ReturnType<typeof import("@/actions/services").listServiceOrders>>;
type Catalog = Awaited<ReturnType<typeof import("@/actions/services").serviceAdminList>> | null;
type CatalogService = NonNullable<Catalog>["rows"][number];
type MaterialLine = { productId: string; quantity: string; mode: string };
const blank = (): CatalogService => ({ id: "", name: "", code: "", category: "", description: "", price: 0, pricingType: "FIXED", minutes: 0, taxable: true, active: true, branchIds: [], branchNames: [], materials: [] });

/** Entèfas lis sèvis ak jesyon katalòg (pri, materyèl, filyal). */
export default function ServicesClient({ list, catalog }: { list: List; catalog: Catalog }) {
  const { translator: t, money } = useTranslator(); const { pending, err, setErr, run } = useRun(); const [editing, setM] = useState<CatalogService | null>(null); const [mats, setMats] = useState<MaterialLine[]>([]);
  const open = (service: CatalogService) => { setErr(""); setM(service); setMats(service.materials); };
  const updateEditing = (patch: Partial<CatalogService>) => setM(previous => previous && { ...previous, ...patch });
  return (<main className="space-y-4 p-4 md:p-8">
    <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-semibold">{t("u_service_pos")}</h1>
      <div className="flex gap-2">{catalog?.canEdit && <button className="rounded-md border border-border px-4 py-2 text-sm" onClick={() => open(blank())}>{t("u_new_service_2")}</button>}
        {list.canCreate && <Link href="/dashboard/services/new" className="btn">{t("u_new_invoice")}</Link>}</div></div>
    <Table empty={t("u_no_service_orders")} head={[t("u_number"), t("u_date_2"), t("u_customer_4"), t("u_service_2"), t("u_status"), t("u_payment"), t("u_total"), t("u_remaining_2")]}
      rows={list.rows.map(row => [<Link key="n" className="underline" href={`/dashboard/services/${row.id}`}>{row.number}</Link>, row.date, row.customer, <span key="s" className="block max-w-60 truncate">{row.services}</span>, t("st_" + row.status), t("st_" + row.paymentStatus), money(row.total), money(row.total - row.paid)])} />
    {catalog && <><h2 className="pt-2 font-semibold">{t("svc_catalog")}</h2>
      <Table empty={t("none")} head={[t("u_name"), t("u_code"), t("u_category"), t("u_price"), t("svc_pricing"), t("svc_minutes"), t("ob_branches"), t("status"), ""]}
        rows={catalog.rows.map(service => [service.name, service.code, service.category, money(service.price), t("svc_pt_" + service.pricingType), service.minutes || "–", service.branchNames.length ? service.branchNames.join(", ") : t("allBranches"),
          <span key="b" className="space-x-1"><Badge tone={service.active ? "ok" : "bad"}>{service.active ? t("active") : "OFF"}</Badge>{!service.taxable && <Badge>{t("tax_exempt")}</Badge>}</span>,
          catalog.canEdit ? <button key="e" className="underline" onClick={() => open(service)}>{t("edit")}</button> : ""])} /></>}
    {editing && catalog && <Modal title={editing.id ? t("edit") : t("u_new_service")} onClose={() => setM(null)}>
      <form className="space-y-2" onSubmit={event => { event.preventDefault(); run(() => createService({ id: editing.id || undefined, name: editing.name, code: editing.code, defaultPrice: editing.price, category: editing.category, description: editing.description, pricingType: editing.pricingType, estimatedMinutes: editing.minutes || undefined, taxable: editing.taxable, active: editing.active, branchIds: editing.branchIds, materials: mats.filter(material => material.productId) }), () => setM(null)); }}>
        <div className="grid grid-cols-2 gap-2"><input required minLength={2} className="input" placeholder={t("u_name")} value={editing.name} onChange={event => updateEditing({ name: event.target.value })} /><input required minLength={2} className="input" placeholder={t("u_code")} value={editing.code} onChange={event => updateEditing({ code: event.target.value })} />
          <label className="text-xs">{t("u_price")} ({t("currency")})<input type="number" step="any" min={0} required className="input" value={editing.price} onChange={event => updateEditing({ price: Number(event.target.value) })} /></label>
          <label className="text-xs">{t("svc_pricing")}<select className="input" value={editing.pricingType} onChange={event => updateEditing({ pricingType: event.target.value })}><option value="FIXED">{t("svc_pt_FIXED")}</option><option value="VARIABLE">{t("svc_pt_VARIABLE")}</option></select></label>
          <input className="input" placeholder={t("u_category")} value={editing.category} onChange={event => updateEditing({ category: event.target.value })} /><label className="text-xs">{t("svc_minutes")}<input type="number" min={0} className="input" value={editing.minutes || ""} onChange={event => updateEditing({ minutes: Number(event.target.value) || 0 })} /></label></div>
        <textarea rows={2} className="input" placeholder={t("description")} value={editing.description} onChange={event => updateEditing({ description: event.target.value })} />
        <div className="text-sm"><p className="font-medium">{t("ob_branches")}</p><p className="text-xs text-sub">{t("svc_branchesHint")}</p><div className="mt-1 flex flex-wrap gap-3">{catalog.branches.map(branch => <label key={branch.id} className="flex items-center gap-1"><input type="checkbox" checked={editing.branchIds.includes(branch.id)} onChange={event => updateEditing({ branchIds: event.target.checked ? [...editing.branchIds, branch.id] : editing.branchIds.filter(branchId => branchId !== branch.id) })} />{branch.name}</label>)}</div></div>
        <div className="flex gap-4 text-sm"><label className="flex items-center gap-2"><input type="checkbox" checked={editing.taxable} onChange={event => updateEditing({ taxable: event.target.checked })} />{t("tax_taxable")}</label><label className="flex items-center gap-2"><input type="checkbox" checked={editing.active} onChange={event => updateEditing({ active: event.target.checked })} />{t("active")}</label></div>
        <p className="text-sm font-medium">{t("u_materials_2")}</p>
        {mats.map((materialValue, i) => <div key={i} className="flex gap-2"><select className="input" value={materialValue.productId} onChange={event => setMats(materials => materials.map((material, j) => j === i ? { ...material, productId: event.target.value } : material))}><option value="">{t("u_product")}</option>{catalog.products.map(product => <option key={product.id} value={product.id}>{product.name}</option>)}</select>
          <input type="number" step="any" min={0} className="input w-20" value={materialValue.quantity} onChange={event => setMats(materials => materials.map((material, j) => j === i ? { ...material, quantity: event.target.value } : material))} />
          <select className="input w-32" value={materialValue.mode} onChange={event => setMats(materials => materials.map((material, j) => j === i ? { ...material, mode: event.target.value } : material))}><option value="FIXED">{t("u_fixed")}</option><option value="VARIABLE">{t("u_variable")}</option><option value="MANUAL">{t("u_manual")}</option></select>
          <button type="button" onClick={() => setMats(materials => materials.filter((_, j) => j !== i))}>✕</button></div>)}
        <button type="button" className="text-sm underline" onClick={() => setMats(materials => [...materials, { productId: "", quantity: "1", mode: "VARIABLE" }])}>{t("u_material")}</button>
        <ErrorText e={err} /><button className="btn w-full" disabled={pending}>{t("save")}</button></form></Modal>}
  </main>);
}
