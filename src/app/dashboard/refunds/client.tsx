"use client";
import { errorMessage } from "@/lib/action-errors";
import { useState } from "react";
import { useTranslator } from "@/i18n/provider";
import { findOrderForReturn, processReturnAction } from "@/actions/refunds";
import { useRun, ErrorText, Table, Select } from "@/components/ui";
type OrderForReturn = Extract<Awaited<ReturnType<typeof findOrderForReturn>>, { ok: true }>["data"];
type ReturnsList = Awaited<ReturnType<typeof import("@/actions/refunds").returnsList>>;
/** Entèfas retou lavant: chèche kòmand, chwazi kantite, ranbouse. */
export default function Client({ list }: { list: ReturnsList }) {
  const { translator: t, money, date } = useTranslator(); const { pending, err, setErr, run } = useRun(); const [num, setNum] = useState(""); const [order, setO] = useState<OrderForReturn | null>(null);
  const [quantities, setQ] = useState<Record<string, { qty: string; restock: boolean }>>({}); const [refund, setRefund] = useState(""); const [accountId, setAcc] = useState(""); const [reason, setReason] = useState(""); const [done, setDone] = useState("");
  const lines = order ? order.items.map(i => ({ i, qty: Number(quantities[i.id]?.qty) || 0, restock: quantities[i.id]?.restock ?? true })).filter(line => line.qty > 0) : [];
  const value = lines.reduce((total, line) => total + line.qty * line.i.unit, 0);
  async function search() { const result = await findOrderForReturn(num); if (result.ok) { setO(result.data); setQ({}); setErr(""); setDone(""); setAcc(result.data.accounts[0]?.id ?? ""); } else { setO(null); setErr(errorMessage(result, t)); } }
  return (<main className="space-y-4 p-4 md:p-8"><h1 className="text-2xl font-semibold">{t("t_refunds")}</h1>
    <div className="flex gap-2"><input className="input max-w-xs" placeholder={`${t("searchOrder")} (ORD-000001)`} value={num} onChange={event => setNum(event.target.value)} onKeyDown={event => event.key === "Enter" && search()} /><button className="btn" onClick={search}>{t("search")}</button></div><ErrorText e={err} />{done && <p className="text-sm text-green-700">{done}</p>}
    {order && <div className="card space-y-3"><p className="font-medium">{order.number} · {order.customer} · {t("total")} {money(order.total, order.currency)} · {t("paid")} {money(order.paid)}</p>
      <Table empty={t("none")} head={[t("returnItems"), "Max", t("amount"), t("qty"), t("restock")]} rows={order.items.map(i => [i.name, i.remaining, money(i.unit), <input key="q" type="number" min="0" max={i.remaining} step="any" className="input w-24" value={quantities[i.id]?.qty ?? ""} onChange={event => setQ({ ...quantities, [i.id]: { qty: event.target.value, restock: quantities[i.id]?.restock ?? true } })} />,
        <input key="r" type="checkbox" checked={quantities[i.id]?.restock ?? true} onChange={event => setQ({ ...quantities, [i.id]: { qty: quantities[i.id]?.qty ?? "", restock: event.target.checked } })} />])} />
      <div className="flex flex-wrap items-end gap-2"><label className="text-sm">{t("refundAmount")}<input type="number" min="0" step="any" className="input w-36" value={refund} onChange={event => setRefund(event.target.value)} /></label>
        <div className="w-48"><Select name="acc" items={order.accounts} /></div><input className="input w-56" placeholder={t("description")} value={reason} onChange={event => setReason(event.target.value)} /></div>
      <p className="text-sm text-sub">≈ {money(value)}</p>
      <button className="btn" disabled={pending || !lines.length} onClick={() => run(() => processReturnAction({ orderId: order.id, reason, refundAmount: Number(refund) || 0, financialAccountId: accountId || undefined, items: lines.map(line => ({ orderItemId: line.i.id, qty: line.qty, restock: line.restock })) }), result => { setDone(`✓ ${money(result.net)} / ${money(result.refunded)}`); setO(null); })}>{t("run")}</button></div>}
    <Table empty={t("none")} head={[t("order"), t("date"), t("restock"), t("refundAmount")]} rows={list.map(row => [row.order, date(row.date), row.restock ? "✓" : "–", money(row.refunded)])} />
  </main>);
}
