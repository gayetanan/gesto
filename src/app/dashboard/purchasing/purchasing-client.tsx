"use client";
import { errorMessage } from "@/lib/action-errors";
import { Table as STable, TableHeader as THead, TableBody as TBody, TableRow as TR, TableHead as TH, TableCell as TD } from "@/components/shadcn/table";
import { Modal } from "@/components/ui";
import { usePrompt } from "@/components/prompt";
import { useTranslator } from "@/i18n/provider";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createPurchaseOrder, createSupplier } from "@/actions/purchasing";

type List = { canCreate: boolean; open: number; rows: { id: string; number: string; supplier: string; status: string; currency: string; total: number; paid: number; received: number; date: string }[] };
type Form = { primary: string; suppliers: { id: string; name: string }[]; currencies: string[]; products: { id: string; name: string; sku: string; cost: number }[]; warehouses: { id: string; name: string }[] };
type Item = { productId: string; quantity: string; unitCost: string };

/** Entèfas lis PO ak fòm nouvo PO. */
export default function PurchasingClient({ list, form }: { list: List; form: Form | null }) {
  const [ask, promptEl] = usePrompt();
  const { translator: t } = useTranslator();
  const router = useRouter(); const [pending, start] = useTransition();
  const [open, setOpen] = useState(false); const [err, setErr] = useState("");
  const [suppliers, setSuppliers] = useState(form?.suppliers ?? []);
  const [formValue, setF] = useState({ supplierId: "", warehouseId: form?.warehouses[0]?.id ?? "", currency: form?.primary ?? "HTG", paymentType: "CREDIT", dueDate: "", notes: "" });
  const [items, setItems] = useState<Item[]>([{ productId: "", quantity: "1", unitCost: "" }]);
  const total = items.reduce((total, i) => total + (Number(i.quantity) || 0) * (Number(i.unitCost) || 0), 0);
  const updateItem = (i: number, patch: Partial<Item>) => setItems(items => items.map((item, j) => j === i ? { ...item, ...patch } : item));

  async function newSupplier() {
    const name = await ask(t("u_supplier_name")); if (!name) return;
    const supplierValue = await createSupplier({ name }); if (supplierValue.ok) { setSuppliers(supplier => [...supplier, supplierValue.data]); setF(previous => ({ ...previous, supplierId: supplierValue.data.id })); } else setErr(errorMessage(supplierValue, t));
  }
  function submit(event: React.FormEvent) {
    event.preventDefault();
    start(async () => {
      const purchaseOrder = await createPurchaseOrder({ ...formValue, dueDate: formValue.dueDate || undefined, items: items.filter(i => i.productId) });
      if (!purchaseOrder.ok) setErr(errorMessage(purchaseOrder, t)); else router.push(`/dashboard/purchasing/${purchaseOrder.data.id}`);
    });
  }
  return (<main className="p-4 md:p-8 space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-semibold">{t("u_purchasing_purchase_orders")}</h1>
      {form && <button className="btn" onClick={() => { setErr(""); setOpen(true); }}>{t("u_new_po")}</button>}</div>
    <div className="card w-fit text-sm"><p className="text-sub">{t("u_open_orders")}</p><p className="text-xl font-semibold">{list.open}</p></div>
    <div className="overflow-x-auto card p-0"><STable className="w-full text-sm"><THead><TR>{["PO", t("u_date_2"), t("u_supplier_2"), t("u_status"), t("u_total"), t("u_received"), t("u_paid_2"), t("u_balance_due")].map(header => <TH key={header} className="p-3 font-medium">{header}</TH>)}</TR></THead>
      <TBody>{list.rows.map(row => (<TR key={row.id} className="border-t border-border">
        <TD className="p-3"><Link className="underline" href={`/dashboard/purchasing/${row.id}`}>{row.number}</Link></TD><TD className="p-3">{row.date}</TD><TD className="p-3">{row.supplier}</TD>
        <TD className="p-3"><span className="rounded-full bg-muted px-2 py-1 text-xs">{t("st_" + row.status)}</span></TD>
        <TD className="p-3">{row.total.toFixed(2)} {row.currency}</TD><TD className="p-3">{row.received.toFixed(2)}</TD><TD className="p-3">{row.paid.toFixed(2)}</TD><TD className="p-3">{Math.max(0, row.total - row.paid).toFixed(2)}</TD></TR>))}
        {list.rows.length === 0 && <TR><TD colSpan={8} className="p-6 text-sub">{t("u_no_purchase_orders")}</TD></TR>}</TBody></STable></div>

    {open && form && <Modal title={t("u_new_purchase_order")} onClose={() => setOpen(false)}><form onSubmit={submit} className="space-y-3 max-h-[95vh]">
      <div className="grid sm:grid-cols-2 gap-3">
        <div className="flex gap-2"><select required className="input" value={formValue.supplierId} onChange={event => setF({ ...formValue, supplierId: event.target.value })}><option value="">{t("u_supplier")}</option>{suppliers.map(supplier => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}</select>
          <button type="button" className="rounded-md border border-border px-3" onClick={newSupplier}>+</button></div>
        <select required className="input" value={formValue.warehouseId} onChange={event => setF({ ...formValue, warehouseId: event.target.value })}>{form.warehouses.map(warehouse => <option key={warehouse.id} value={warehouse.id}>{warehouse.name}</option>)}</select>
        <select className="input" value={formValue.currency} onChange={event => setF({ ...formValue, currency: event.target.value })}>{form.currencies.map(currency => <option key={currency}>{currency}</option>)}</select>
        <select className="input" value={formValue.paymentType} onChange={event => setF({ ...formValue, paymentType: event.target.value })}><option value="CREDIT">{t("u_credit_purchase")}</option><option value="CASH">{t("u_cash_purchase_pay_before_receivi")}</option></select>
        <label className="text-sm">{t("u_due_date")}<input type="date" className="input mt-1" value={formValue.dueDate} onChange={event => setF({ ...formValue, dueDate: event.target.value })} /></label>
        <label className="text-sm">{t("u_note")}<input className="input mt-1" value={formValue.notes} onChange={event => setF({ ...formValue, notes: event.target.value })} /></label></div>
      <div className="space-y-2">{items.map((it, i) => (<div key={i} className="flex gap-2">
        <select className="input" value={it.productId} onChange={event => updateItem(i, { productId: event.target.value, unitCost: String(form.products.find(product => product.id === event.target.value)?.cost ?? "") })}><option value="">{t("u_product")}</option>{form.products.map(product => <option key={product.id} value={product.id}>{product.name} ({product.sku})</option>)}</select>
        <input type="number" min="0" step="any" className="input w-24" placeholder={t("u_quantity")} value={it.quantity} onChange={event => updateItem(i, { quantity: event.target.value })} />
        <input type="number" min="0" step="any" className="input w-28" placeholder={t("u_cost")} value={it.unitCost} onChange={event => updateItem(i, { unitCost: event.target.value })} />
        <button type="button" className="px-2" onClick={() => setItems(items => items.filter((_, j) => j !== i))}>✕</button></div>))}
        <button type="button" className="text-sm underline" onClick={() => setItems(items => [...items, { productId: "", quantity: "1", unitCost: "" }])}>{t("u_add_line")}</button></div>
      <p className="text-right font-semibold">{t("u_total_2")} {total.toFixed(2)} {formValue.currency}</p>
      {err && <p className="text-sm text-red-600">{err}</p>}
      <div className="flex justify-end gap-2"><button type="button" className="px-4 py-2 text-sm" onClick={() => setOpen(false)}>{t("u_cancel")}</button><button className="btn" disabled={pending}>{pending ? "…" : t("u_create_po")}</button></div>
    </form></Modal>}
  {promptEl}</main>);
}
