"use client";
import { Table as STable, TableHeader as THead, TableBody as TBody, TableRow as TR, TableHead as TH, TableCell as TD } from "@/components/shadcn/table";
import { usePrompt } from "@/components/prompt";
import { toast } from "@/components/toast";
import { AttachmentsPanel } from "@/components/attachments";
import { useT } from "@/i18n/provider";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startService, completeServiceAction, deliverService, cancelServiceOrderAction, payServiceOrder, refundServiceLine } from "@/actions/services";
import { cleanAmount } from "@/i18n/dict";
type ServiceOrder = Awaited<ReturnType<typeof import("@/actions/services").getServiceOrder>>;
type R = { ok: true; data?: unknown } | { ok: false; error: string };

/** Entèfas detay kòmand sèvis: kòmanse, livre, fini, peye, anile, ranbouse. */
export default function OrderClient({ o: order }: { o: ServiceOrder }) {
  const [ask, promptEl] = usePrompt();
  const { t } = useT();
  const router = useRouter(); const [pending, start] = useTransition(); const [err, setErr] = useState(""); const [used, setUsed] = useState<Record<string, string>>({});
  const run = (action: () => Promise<R>) => start(async () => { const result = await action(); if (!result.ok) setErr(result.error); else { setErr(""); if ("data" in result && (result.data as { pending?: unknown } | undefined)?.pending === true) toast("sentForApproval"); router.refresh(); } });
  const money = (amount: number) => `${cleanAmount(amount).toFixed(2)} ${order.currency}`, flags = order.flags, balance = order.total - order.paid;
  return (<main className="p-4 md:p-8 max-w-4xl space-y-4">
    <Link href="/dashboard/services" className="no-print text-sm text-sub underline">{t("u_all_services")}</Link>
    <div className="flex flex-wrap items-center gap-3"><h1 className="text-2xl font-semibold">{t("u_invoice")} {order.number}</h1><span className="rounded-full bg-muted px-3 py-1 text-sm">{t("st_" + order.status)}</span><span className="rounded-full bg-muted px-3 py-1 text-sm">{t("st_" + order.paymentStatus)}</span>
      <span className="no-print ml-auto flex gap-2"><Link className="rounded-md border border-border px-3 py-1 text-sm" href={`/dashboard/sales/invoice/${order.id}`}>{t("inv_letter")}</Link><Link className="rounded-md border border-border px-3 py-1 text-sm" href={`/dashboard/pos/receipt/${order.id}`}>{t("inv_receipt80")}</Link></span></div>
    <p className="text-sm text-sub">{order.date} {t("u_customer_2")} {order.customer}{order.notes && ` · Nòt: ${order.notes}`}</p>{err && <p className="text-sm text-red-600">{err}</p>}
    {order.items.map(i => (<section key={i.id} className="card space-y-2"><div className="flex flex-wrap items-center gap-3"><b className="flex-1">{i.name} {t("u_")} {i.qty}</b><span>{money(i.total)}</span><span className="rounded-full bg-muted px-2 py-0.5 text-xs">{t("st_" + i.status)}</span></div>
      <STable className="w-full text-sm"><THead className="text-left text-sub"><TR><TH>{t("u_materials_2")}</TH><TH>{t("u_planned")}</TH><TH>{t("u_used")}</TH></TR></THead><TBody>{i.materials.map(material => <TR key={material.productId}><TD>{material.name}</TD><TD>{material.planned}</TD>
        <TD>{["PENDING", "IN_PROGRESS"].includes(i.status) && flags.canUpdate ? <input type="number" min="0" step="any" className="input w-24 no-print" defaultValue={material.planned} onChange={event => setUsed(usage => ({ ...usage, [i.id + material.productId]: event.target.value }))} /> : material.used}</TD></TR>)}
        {i.materials.length === 0 && <TR><TD colSpan={3} className="text-sub">{t("u_no_materials")}</TD></TR>}</TBody></STable>
      {i.profit !== null && <p className="text-sm">{t("u_revenue")} {money(i.total)} {t("u_materials")} {money(i.materialCost)} = <b>{t("u_gross_profit")} {money(i.profit)}</b></p>}
      {flags.canRefund && !["CANCELLED", "REFUNDED"].includes(i.status) && <button className="no-print text-sm underline" disabled={pending} onClick={async () => { const amount = await ask(`${t("refundAmount")} (${order.currency})`, "0"); if (amount === null) return; run(() => refundServiceLine({ itemId: i.id, refundAmount: Number(amount) || 0, financialAccountId: order.accounts[0]?.id })); }}>{t("refundLine")}</button>}
      <div className="no-print flex gap-2">{flags.canUpdate && i.status === "PENDING" && <button className="btn" disabled={pending} onClick={() => run(() => startService(i.id))}>{t("u_start")}</button>}
        {flags.canUpdate && ["PENDING", "IN_PROGRESS"].includes(i.status) && <button className="btn" disabled={pending} onClick={() => run(() => completeServiceAction(i.id, i.materials.map(material => ({ productId: material.productId, qty: Number(used[i.id + material.productId] ?? material.planned) }))))}>{t("u_complete_consume_materials")}</button>}
        {flags.canUpdate && i.status === "COMPLETED" && <button className="btn" disabled={pending} onClick={() => run(() => deliverService(i.id))}>{t("u_mark_as_delivered")}</button>}</div></section>))}
    <div className="card text-sm space-y-1">{order.discount > 0 && <div className="flex justify-between"><span>{t("u_discount")}</span><span>−{money(order.discount)}</span></div>}<div className="flex justify-between font-semibold text-lg"><span>{t("u_total")}</span><span>{money(order.total)}</span></div>
      <div className="flex justify-between"><span>{t("u_paid_2")}</span><span>{money(order.paid)}</span></div><div className="flex justify-between font-semibold"><span>{t("u_remaining_2")}</span><span>{money(balance)}</span></div>
      <ul className="divide-y divide-border pt-2">{order.payments.map(payment => <li key={payment.id} className="py-1 flex justify-between"><span>{payment.date} · {payment.account}</span><span>{money(payment.amount)}</span></li>)}</ul></div>
    {balance > 0 && order.status !== "CANCELLED" && flags.canCreate && <form className="no-print flex flex-wrap gap-2" onSubmit={event => { event.preventDefault(); const formElement = event.currentTarget, values = Object.fromEntries(new FormData(formElement)) as Record<string, string>; run(async () => { const result = await payServiceOrder({ orderId: order.id, ...values }); if (result.ok) formElement.reset(); return result; }); }}>
      <select name="financialAccountId" className="input w-48">{order.accounts.map(account => <option key={account.id} value={account.id}>{account.name}</option>)}</select><input name="amount" type="number" step="any" required defaultValue={balance} className="input w-32" /><button className="btn" disabled={pending}>{t("u_record_payment")}</button></form>}
    {flags.canCancel && order.serviceOnly && order.paid === 0 && order.status !== "CANCELLED" && <button className="no-print text-sm text-red-600 underline" onClick={async () => { const reason = await ask(t("u_cancellation_reason")); if (reason !== null) run(() => cancelServiceOrderAction(order.id, reason)); }}>{t("u_cancel_the_order")}</button>}
    <AttachmentsPanel entity="Order" entityId={order.id} />
  {promptEl}</main>);
}
