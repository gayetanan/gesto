"use client";
import { usePrompt } from "@/components/prompt";
import { computeTax } from "@/lib/tax";
import { useT } from "@/i18n/provider";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { checkout, quickCustomer } from "@/actions/pos";
import { cleanAmount } from "@/i18n/dict";

type Data = Awaited<ReturnType<typeof import("@/actions/pos").posCatalog>>;
type Product = Data["products"][number];

/** Entèfas kès POS: chèche/eskane pwodui, panye, rabè, peman, resi. */
export default function PosClient({ data }: { data: Data }) {
  const [ask, promptEl] = usePrompt();
  const { t } = useT();
  const router = useRouter(); const [pending, start] = useTransition();
  const [query, setQ] = useState(""); const [cat, setCat] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [discount, setDiscount] = useState(0); const [customerId, setCustomerId] = useState("");
  const [customers, setCustomers] = useState(data.customers);
  const [pays, setPays] = useState<{ accountId: string; amount: number }[]>([]);
  const [err, setErr] = useState("");
  const cats = useMemo(() => [...new Set(data.products.map(product => product.category).filter(Boolean))], [data.products]);
  const byId = useMemo(() => new Map(data.products.map(product => [product.id, product])), [data.products]);
  const shown = data.products.filter(product => (!cat || product.category === cat) && (!query || (product.name + product.sku + product.barcode).toLowerCase().includes(query.toLowerCase())));

  function add(id: string, quantity = 1) {
    const product = byId.get(id)!;
    setCart(cart => { const next = Math.max(0, (cart[id] ?? 0) + quantity);
      if (next > product.available) { setErr(`Stock pa sifi pou ${product.name} (${product.available})`); return cart; }
      setErr(""); const nextValue = { ...cart }; if (next === 0) delete nextValue[id]; else nextValue[id] = next; return nextValue; });
  }
  function scan(event: React.KeyboardEvent<HTMLInputElement>) { // barcode scanners "type" the code then press Enter
    if (event.key !== "Enter") return; const code = query.trim(); const productValue = data.products.find(product => product.barcode === code || product.sku === code);
    if (productValue) { add(productValue.id); setQ(""); }
  }
  const lines = Object.entries(cart).map(([id, qty]) => ({ p: byId.get(id)!, qty }));
  const subtotal = lines.reduce((total, line) => total + line.p.price * line.qty, 0);
  const tx = computeTax(lines.map(line => ({ total: line.p.price * line.qty, taxable: line.p.taxable })), discount, data.tax);
  const total = Math.max(0, tx.total); const paid = pays.reduce((total, payment) => total + payment.amount, 0);
  const money = (amount: number) => `${cleanAmount(amount).toFixed(2)} ${data.currency}`;

  async function newCustomer() {
    const name = await ask(t("u_customer_name")); if (!name) return;
    const result = await quickCustomer({ name }); if (result.ok) { setCustomers(customer => [...customer, result.data]); setCustomerId(result.data.id); } else setErr(result.error);
  }
  function pay() {
    start(async () => {
      const result = await checkout({ items: lines.map(line => ({ productId: line.p.id, qty: line.qty })), customerId: customerId || undefined, discount, payments: pays.filter(payment => payment.amount > 0).map(payment => ({ financialAccountId: payment.accountId, amount: payment.amount })) });
      if (!result.ok) setErr(result.error); else router.push(`/dashboard/sales/print/${result.data.orderId}`);
    });
  }

  return (<main className="p-3 md:p-6 grid lg:grid-cols-[1fr_380px] gap-4">
    <section className="space-y-3 min-w-0">
      <input autoFocus className="input" placeholder={t("u_search_or_scan_barcode")} value={query} onChange={event => setQ(event.target.value)} onKeyDown={scan} />
      <div className="flex gap-2 overflow-x-auto pb-1">{["", ...cats].map(categoryName => <button key={categoryName} onClick={() => setCat(categoryName)} className={"rounded-full border border-border px-4 py-2 text-sm whitespace-nowrap " + (cat === categoryName ? "bg-primary text-white" : "bg-white")}>{categoryName || t("u_all")}</button>)}</div>
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">{shown.map(product => (
        <button key={product.id} disabled={product.available <= 0} onClick={() => add(product.id)} className="card text-left min-h-24 active:scale-95 disabled:opacity-40">
          {product.image && /* eslint-disable-next-line @next/next/no-img-element */ <img src={product.image} alt="" loading="lazy" className="mb-2 h-20 w-full rounded object-cover" />}
          <p className="font-medium leading-tight">{product.name}</p><p className="text-sm text-sub">{product.sku}</p>
          <p className="mt-1 font-semibold">{money(product.price)}</p><p className="text-xs text-sub">{t("u_stock_2")} {product.available}</p></button>))}
        {shown.length === 0 && <p className="text-sub col-span-full">{t("u_no_products")}</p>}</div>
    </section>
    <aside className="card space-y-3 h-fit lg:sticky lg:top-4">
      <h2 className="font-semibold">{t("u_cart")} {data.businessName}</h2>
      <ul className="divide-y divide-border">{lines.map(({ p: product, qty }) => (<li key={product.id} className="py-2 flex items-center gap-2">
        <div className="flex-1 min-w-0"><p className="text-sm truncate">{product.name}</p><p className="text-xs text-sub">{money(product.price)}</p></div>
        <button className="size-9 rounded-md border border-border" onClick={() => add(product.id, -1)}>−</button><span className="w-8 text-center">{qty}</span>
        <button className="size-9 rounded-md border border-border" onClick={() => add(product.id, 1)}>+</button>
        <span className="w-24 text-right text-sm">{money(product.price * qty)}</span></li>))}
        {lines.length === 0 && <li className="py-4 text-sm text-sub">{t("u_cart_is_empty")}</li>}</ul>
      <div className="flex gap-2"><select className="input" value={customerId} onChange={event => setCustomerId(event.target.value)}><option value="">{t("u_customer_anonymous")}</option>{customers.map(customer => <option key={customer.id} value={customer.id}>{customer.name}</option>)}</select>
        <button className="rounded-md border border-border px-3 text-sm" onClick={newCustomer}>+</button></div>
      {data.canDiscount && <label className="block text-sm">{t("u_discount_2")}{data.currency})<input type="number" min={0} className="input mt-1" value={discount || ""} onChange={event => setDiscount(Number(event.target.value) || 0)} /></label>}
      <div className="text-sm space-y-1"><div className="flex justify-between"><span>{t("u_subtotal")}</span><span>{money(subtotal)}</span></div>
        {discount > 0 && <div className="flex justify-between"><span>{t("u_discount")}</span><span>−{money(discount)}</span></div>}
        {tx.tax > 0 && <div className="flex justify-between"><span>{data.tax.name} ({data.tax.rate}%)</span><span>{money(tx.tax)}</span></div>}
        <div className="flex justify-between text-lg font-semibold"><span>{t("u_total")}</span><span>{money(total)}</span></div></div>
      <div className="space-y-2">{pays.map((paymentValue, i) => (<div key={i} className="flex gap-2">
        <select className="input" value={paymentValue.accountId} onChange={event => setPays(payments => payments.map((payment, j) => j === i ? { ...payment, accountId: event.target.value } : payment))}>{data.accounts.map(account => <option key={account.id} value={account.id}>{account.name}</option>)}</select>
        <input type="number" min={0} className="input w-28" value={paymentValue.amount || ""} onChange={event => setPays(payments => payments.map((payment, j) => j === i ? { ...payment, amount: Number(event.target.value) || 0 } : payment))} />
        <button className="px-2" onClick={() => setPays(payments => payments.filter((_, j) => j !== i))}>✕</button></div>))}
        <div className="flex gap-2 text-sm"><button className="rounded-md border border-border px-3 py-2" disabled={!data.accounts.length} onClick={() => setPays([{ accountId: data.accounts[0].id, amount: total }])}>{t("u_pay_in_full")}</button>
          <button className="rounded-md border border-border px-3 py-2" disabled={!data.accounts.length} onClick={() => setPays(payments => [...payments, { accountId: data.accounts[0].id, amount: Math.max(0, total - paid) }])}>{t("u_partial_payment")}</button></div>
        <p className="text-sm text-sub">{t("u_paid")} {money(paid)} {t("u_remaining")} {money(Math.max(0, total - paid))}</p></div>
      {err && <p className="text-sm text-red-600">{err}</p>}
      <button className="btn w-full py-3 text-base" disabled={pending || lines.length === 0 || paid > total} onClick={pay}>{pending ? "…" : t("u_complete_sale")}</button>
    </aside>{promptEl}</main>);
}
