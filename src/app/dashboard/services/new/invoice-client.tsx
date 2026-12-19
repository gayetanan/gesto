"use client";
import { usePrompt } from "@/components/prompt";
import { computeTax } from "@/lib/tax";
import { useT } from "@/i18n/provider";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createServiceOrder } from "@/actions/services";
import { quickCustomer } from "@/actions/pos";
import { resolveMaterials } from "@/lib/materials";
import { cleanAmount } from "@/i18n/dict";

type Data = Awaited<ReturnType<typeof import("@/actions/services").serviceCatalog>>;
type Line = { serviceId: string; description: string; qty: string; price: string; manual: Record<string, string>; extra: { productId: string; qty: string }[] };
const blank = (): Line => ({ serviceId: "", description: "", qty: "1", price: "", manual: {}, extra: [] });

/** QuickBooks-style invoice creation: customer, service lines with materials, discount, notes, payments. */
export default function InvoiceClient({ data }: { data: Data }) {
  const [ask, promptEl] = usePrompt();
  const { t } = useT();
  const router = useRouter(); const [pending, start] = useTransition(); const [err, setErr] = useState("");
  const [customers, setCustomers] = useState(data.customers); const [customerId, setCustomerId] = useState("");
  const [lines, setLines] = useState<Line[]>([blank()]); const [discount, setDiscount] = useState(0); const [notes, setNotes] = useState("");
  const [pays, setPays] = useState<{ accountId: string; amount: number }[]>([]);
  const serviceItem = (id: string) => data.services.find(service => service.id === id);
  const updateLine = (i: number, patch: Partial<Line>) => setLines(lines => lines.map((line, j) => j === i ? { ...line, ...patch } : line));
  const manualOf = (line: Line) => Object.entries(line.manual).map(([productId, value]) => ({ productId, qty: Number(value) || 0 }));
  const extraOf = (line: Line) => line.extra.filter(material => material.productId).map(material => ({ productId: material.productId, qty: Number(material.qty) || 0 }));
  const amount = (line: Line) => (Number(line.qty) || 0) * (Number(line.price) || 0);
  const subtotal = lines.reduce((total, line) => total + amount(line), 0), tx = computeTax(lines.map(line => ({ total: amount(line), taxable: serviceItem(line.serviceId)?.taxable ?? true })), discount, data.tax), total = Math.max(0, tx.total), paid = pays.reduce((total, payment) => total + payment.amount, 0);
  const money = (amount: number) => `${cleanAmount(amount).toFixed(2)} ${data.currency}`;
  const productName = (id: string) => data.products.find(product => product.id === id)?.name ?? id;

  async function newCustomer() { const name = await ask(t("u_customer_name")); if (!name) return; const result = await quickCustomer({ name }); if (result.ok) { setCustomers(customer => [...customer, result.data]); setCustomerId(result.data.id); } else setErr(result.error); }
  function create() {
    start(async () => {
      const serviceOrder = await createServiceOrder({ customerId: customerId || undefined, discount, notes: notes || undefined,
        lines: lines.filter(line => line.serviceId).map(line => ({ serviceId: line.serviceId, qty: Number(line.qty), unitPrice: Number(line.price), description: line.description || undefined, manual: manualOf(line), extra: extraOf(line) })),
        payments: pays.filter(payment => payment.amount > 0).map(payment => ({ financialAccountId: payment.accountId, amount: payment.amount })) });
      if (!serviceOrder.ok) setErr(serviceOrder.error); else router.push(`/dashboard/services/${serviceOrder.data.orderId}`);
    });
  }
  return (<main className="p-4 md:p-8 max-w-4xl space-y-4"><h1 className="text-2xl font-semibold">{t("u_new_service_invoice")}</h1>
    <div className="flex gap-2 max-w-md"><select className="input" value={customerId} onChange={event => setCustomerId(event.target.value)}><option value="">{t("u_customer_anonymous")}</option>{customers.map(customer => <option key={customer.id} value={customer.id}>{customer.name}</option>)}</select>
      <button className="rounded-md border border-border px-3" onClick={newCustomer}>{t("u_customer_3")}</button></div>
    <div className="space-y-3">{lines.map((line, i) => { const serviceValue = serviceItem(line.serviceId);
      const mats = serviceValue ? resolveMaterials(serviceValue.materials.map(material => ({ productId: material.productId, quantity: material.qty, mode: material.mode })), Number(line.qty) || 0, manualOf(line), extraOf(line)) : [];
      return (<div key={i} className="card space-y-2">
        <div className="grid sm:grid-cols-[1fr_1.2fr_80px_110px_110px_auto] gap-2 items-center">
          <select className="input" value={line.serviceId} onChange={event => updateLine(i, { serviceId: event.target.value, price: String(serviceItem(event.target.value)?.price ?? ""), description: "", manual: {} })}><option value="">{t("u_service")}</option>{data.services.map(service => <option key={service.id} value={service.id}>{service.name}</option>)}</select>
          <input className="input" placeholder={t("u_description")} value={line.description} onChange={event => updateLine(i, { description: event.target.value })} />
          <input type="number" min="0" step="any" className="input" value={line.qty} onChange={event => updateLine(i, { qty: event.target.value })} />
          <input type="number" min="0" step="any" className="input" value={line.price} disabled={!data.canEditPrice} title={data.canEditPrice ? "" : "Ou pa gen pèmisyon pou modifye pri"} onChange={event => updateLine(i, { price: event.target.value })} />
          <span className="text-right text-sm font-medium">{money(amount(line))}</span><button onClick={() => setLines(lines => lines.filter((_, j) => j !== i))}>✕</button></div>
        {serviceValue && <div className="rounded-md bg-muted p-3 text-sm space-y-1"><p className="font-medium">{t("u_materials_to_be_used")}</p>
          {serviceValue.materials.filter(material => material.mode === "MANUAL").map(material => <label key={material.productId} className="flex items-center gap-2">{material.name} {t("u_manual")}<input type="number" min="0" step="any" className="input w-24" value={line.manual[material.productId] ?? ""} onChange={event => updateLine(i, { manual: { ...line.manual, [material.productId]: event.target.value } })} /></label>)}
          {line.extra.map((materialValue, index) => <div key={index} className="flex gap-2"><select className="input" value={materialValue.productId} onChange={event => updateLine(i, { extra: line.extra.map((material, j) => j === index ? { ...material, productId: event.target.value } : material) })}><option value="">{t("u_other_product")}</option>{data.products.map(product => <option key={product.id} value={product.id}>{product.name} {t("u_stock_3")} {product.available})</option>)}</select>
            <input type="number" min="0" step="any" className="input w-24" value={materialValue.qty} onChange={event => updateLine(i, { extra: line.extra.map((material, j) => j === index ? { ...material, qty: event.target.value } : material) })} /><button onClick={() => updateLine(i, { extra: line.extra.filter((_, j) => j !== index) })}>✕</button></div>)}
          <button className="underline" onClick={() => updateLine(i, { extra: [...line.extra, { productId: "", qty: "1" }] })}>{t("u_add_another_product_as_material")}</button>
          <p className="text-sub">{mats.length ? mats.map(material => `${productName(material.productId)} ×${material.qty}`).join(" · ") : t("u_no_materials_2")}</p></div>}</div>); })}
      <button className="text-sm underline" onClick={() => setLines(lines => [...lines, blank()])}>{t("u_add_service")}</button></div>
    <textarea className="input" rows={2} placeholder={t("u_note")} value={notes} onChange={event => setNotes(event.target.value)} />
    <div className="grid md:grid-cols-2 gap-4"><div className="space-y-2">
      {pays.map((paymentValue, i) => <div key={i} className="flex gap-2"><select className="input" value={paymentValue.accountId} onChange={event => setPays(payments => payments.map((payment, j) => j === i ? { ...payment, accountId: event.target.value } : payment))}>{data.accounts.map(account => <option key={account.id} value={account.id}>{account.name}</option>)}</select>
        <input type="number" min="0" className="input w-28" value={paymentValue.amount || ""} onChange={event => setPays(payments => payments.map((payment, j) => j === i ? { ...payment, amount: Number(event.target.value) || 0 } : payment))} /><button onClick={() => setPays(payments => payments.filter((_, j) => j !== i))}>✕</button></div>)}
      <button className="text-sm underline" disabled={!data.accounts.length} onClick={() => setPays(payments => [...payments, { accountId: data.accounts[0].id, amount: Math.max(0, total - paid) }])}>{t("u_record_payment_full_or_partial")}</button></div>
      <div className="card text-sm space-y-1">{data.canEditPrice && <label className="flex justify-between items-center">{t("u_discount")}<input type="number" min="0" className="input w-32" value={discount || ""} onChange={event => setDiscount(Number(event.target.value) || 0)} /></label>}
        <div className="flex justify-between"><span>{t("u_subtotal")}</span><span>{money(subtotal)}</span></div>{tx.tax > 0 && <div className="flex justify-between"><span>{data.tax.name} ({data.tax.rate}%)</span><span>{money(tx.tax)}</span></div>}<div className="flex justify-between text-lg font-semibold"><span>{t("u_total")}</span><span>{money(total)}</span></div>
        <div className="flex justify-between text-sub"><span>{t("u_paid_remaining")}</span><span>{money(paid)} / {money(Math.max(0, total - paid))}</span></div></div></div>
    {err && <p className="text-sm text-red-600">{err}</p>}
    <button className="btn py-3" disabled={pending || !lines.some(line => line.serviceId) || paid > total} onClick={create}>{pending ? "…" : t("u_create_invoice")}</button>{promptEl}</main>);
}
