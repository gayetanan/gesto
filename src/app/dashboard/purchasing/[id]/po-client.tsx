"use client";
import { Table as STable, TableHeader as THead, TableBody as TBody, TableRow as TR, TableHead as TH, TableCell as TD } from "@/components/shadcn/table";
import { usePrompt } from "@/components/prompt";
import { toast } from "@/components/toast";
import { AttachmentsPanel } from "@/components/attachments";
import { useT } from "@/i18n/provider";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { submitPO, approvePO, orderPO, cancelPO, receiveGoods, validateGoodsReceipt, payPurchase, addPurchaseExpense, returnToSupplier } from "@/actions/purchasing";
import { cleanAmount } from "@/i18n/dict";

type PurchaseOrderData = Awaited<ReturnType<typeof import("@/actions/purchasing").getPurchaseOrder>>;
type ActionOutcome = { ok: true; data?: unknown } | { ok: false; error: string };

type PurchaseReturns = Awaited<ReturnType<typeof import("@/actions/purchasing").purchaseReturnsOf>>;
/** Entèfas detay PO: apwouve, kòmande, resevwa, peye, depans adisyonèl, retou. */
export default function PoClient({ po: purchaseOrder, returns }: { po: PurchaseOrderData; returns: PurchaseReturns }) {
  const [ask, promptEl] = usePrompt();
  const { t } = useT();
  const router = useRouter(); const [pending, start] = useTransition(); const [err, setErr] = useState("");
  const run = (action: () => Promise<ActionOutcome>) => start(async () => { const result = await action(); if (!result.ok) setErr(result.error); else { setErr(""); if ("data" in result && (result.data as { pending?: unknown } | undefined)?.pending === true) toast("sentForApproval"); router.refresh(); } });
  const eventValue = (event: React.FormEvent<HTMLFormElement>) => { event.preventDefault(); const formElement = event.currentTarget; return { f: formElement, v: Object.fromEntries(new FormData(formElement)) as Record<string, string> }; };
  const money = (amount: number) => `${cleanAmount(amount).toFixed(2)} ${purchaseOrder.currency}`;
  const status = purchaseOrder.status, flags = purchaseOrder.flags;
  const receivable = ["ORDERED", "PARTIALLY_RECEIVED"].includes(status), payable = [...["ORDERED", "PARTIALLY_RECEIVED", "RECEIVED"]].includes(status), expensable = ["APPROVED", "ORDERED", "PARTIALLY_RECEIVED"].includes(status);
  const landed = purchaseOrder.receivedValue + purchaseOrder.extraAllocated;

  function receive(event: React.FormEvent<HTMLFormElement>) {
    const { f: formElement, v: values } = eventValue(event);
    const items = purchaseOrder.items.map(i => ({ orderItemId: i.id, qty: Number(values["q_" + i.id]) || 0 })).filter(i => i.qty > 0);
    run(async () => { const result = await receiveGoods({ orderId: purchaseOrder.id, notes: values.notes, validate: values.validate === "on", items }); if (result.ok) formElement.reset(); return result; });
  }
  const ActionButton = ({ children, onClick, danger }: { children: React.ReactNode; onClick: () => void; danger?: boolean }) =>
    <button disabled={pending} onClick={onClick} className={danger ? "rounded-md border border-border px-4 py-2 text-sm text-red-600" : "btn"}>{children}</button>;
  const AccountSelect = () => <select name="financialAccountId" className="input" required>{purchaseOrder.accounts.map(account => <option key={account.id} value={account.id}>{account.name}</option>)}</select>;

  return (<main className="p-4 md:p-8 space-y-5 max-w-5xl">
    <Link href="/dashboard/purchasing" className="text-sm text-sub underline">{t("u_all_pos")}</Link>
    <div className="flex flex-wrap items-center gap-3"><h1 className="text-2xl font-semibold">{purchaseOrder.number}</h1><span className="rounded-full bg-muted px-3 py-1 text-sm">{t("st_" + status)}</span>
      <span className="text-sm text-sub">{purchaseOrder.supplier} · {purchaseOrder.paymentType === "CASH" ? t("u_cash") : t("u_credit")}{purchaseOrder.dueDate && ` · limit ${purchaseOrder.dueDate}`}</span></div>
    <div className="flex flex-wrap gap-2">
      {status === "DRAFT" && flags.canUpdate && <ActionButton onClick={() => run(() => submitPO(purchaseOrder.id))}>{t("u_submit_for_approval")}</ActionButton>}
      {status === "PENDING_APPROVAL" && flags.canApprove && <ActionButton onClick={() => run(() => approvePO(purchaseOrder.id))}>{t("u_approve")}</ActionButton>}
      {status === "APPROVED" && flags.canUpdate && <ActionButton onClick={() => run(() => orderPO(purchaseOrder.id))}>{t("u_mark_as_ordered")}</ActionButton>}
      {["DRAFT", "PENDING_APPROVAL", "APPROVED", "ORDERED"].includes(status) && flags.canCancel && <ActionButton danger onClick={async () => { const reason = await ask(t("u_cancellation_reason")); if (reason !== null) run(() => cancelPO(purchaseOrder.id, reason)); }}>{t("u_cancel")}</ActionButton>}</div>
    {err && <p className="text-sm text-red-600">{err}</p>}

    <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-sm">
      {[[t("u_goods"), money(purchaseOrder.total)], [t("u_additional_costs"), money(purchaseOrder.extra)], [t("u_received_value"), money(purchaseOrder.receivedValue)], [t("u_paid_2"), money(purchaseOrder.paid)], [t("u_balance_due"), money(Math.max(0, purchaseOrder.total - purchaseOrder.paid))]].map(([title, value]) =>
        <div key={title} className="card"><p className="text-sub">{title}</p><p className="font-semibold">{value}</p></div>)}</div>

    <section className="card p-0 overflow-x-auto"><STable className="w-full text-sm"><THead><TR>{[t("u_products"), t("u_ordered"), t("u_received"), t("u_remaining_2"), t("u_cost"), t("u_total")].map(header => <TH key={header} className="p-3 font-medium">{header}</TH>)}</TR></THead>
      <TBody>{purchaseOrder.items.map(i => <TR key={i.id} className="border-t border-border"><TD className="p-3">{i.name} <span className="text-sub">{i.sku}</span></TD><TD className="p-3">{i.qty}</TD><TD className="p-3">{i.received}</TD><TD className="p-3">{i.qty - i.received}</TD><TD className="p-3">{i.unitCost.toFixed(2)}</TD><TD className="p-3">{(i.qty * i.unitCost).toFixed(2)}</TD></TR>)}</TBody></STable></section>

    <section className="card space-y-3"><h2 className="font-semibold">{t("u_goods_receipt")}</h2>
      {receivable && flags.canCreate && <form onSubmit={receive} className="space-y-2">
        {purchaseOrder.items.filter(i => i.qty > i.received).map(i => <label key={i.id} className="flex items-center gap-3 text-sm"><span className="flex-1">{i.name} {t("u_remaining_3")} {i.qty - i.received})</span>
          <input name={"q_" + i.id} type="number" min="0" max={i.qty - i.received} step="any" placeholder="0" className="input w-28" /></label>)}
        <input name="notes" className="input" placeholder={t("u_note_optional")} />
        <label className="text-sm flex items-center gap-2"><input type="checkbox" name="validate" defaultChecked /> {t("u_validate_immediately_stock_incre")}</label>
        <button className="btn" disabled={pending}>{t("u_create_receipt")}</button></form>}
      {!receivable && <p className="text-sm text-sub">{t("u_receiving_is_possible_only_when_")}</p>}
      <ul className="divide-y divide-border text-sm">{purchaseOrder.receipts.map(receipt => <li key={receipt.id} className="py-2 flex flex-wrap items-center gap-3">
        <b>{receipt.number}</b><span>{receipt.date}</span><span className="rounded-full bg-muted px-2 py-0.5 text-xs">{receipt.status === "VALIDATED" ? t("u_validate") : t("u_draft")}</span>
        <span className="flex-1 text-sub">{receipt.lines.map(line => `${line.name} ×${line.qty}`).join(", ")}</span>
        {receipt.status === "DRAFT" && flags.canCreate && <button className="underline" disabled={pending} onClick={() => run(() => validateGoodsReceipt(receipt.id))}>{t("u_validate")}</button>}</li>)}
        {purchaseOrder.receipts.length === 0 && <li className="py-2 text-sub">{t("u_no_receipts")}</li>}</ul>
      {purchaseOrder.receivedValue > 0 && <p className="text-sm text-sub">{t("u_value_of_goods_received_allocate")} <b>{money(landed)}</b> {t("u_true_acquisition_cost_entered_in")}</p>}</section>

    {(status === "RECEIVED" || status === "PARTIALLY_RECEIVED") && flags.canCreate && purchaseOrder.receivedValue > 0 && (
      <section className="card space-y-3"><h2 className="font-semibold">{t("supplierReturn")}</h2>
        <form className="space-y-2" onSubmit={event => { const { f: formElement, v: values } = eventValue(event); const items = purchaseOrder.items.map(i => ({ orderItemId: i.id, qty: Number(values["r_" + i.id]) || 0 })).filter(i => i.qty > 0);
          run(async () => { const result = await returnToSupplier({ orderId: purchaseOrder.id, notes: values.notes, refundAmount: Number(values.refund) || 0, financialAccountId: values.financialAccountId || undefined, items }); if (result.ok) formElement.reset(); return result; }); }}>
          {purchaseOrder.items.filter(i => i.received - i.returned > 0).map(i => <label key={i.id} className="flex items-center gap-3 text-sm"><span className="flex-1">{i.name} ({t("netReceived")}: {i.received - i.returned})</span>
            <input name={"r_" + i.id} type="number" min="0" max={i.received - i.returned} step="any" placeholder="0" className="input w-28" /></label>)}
          <input name="notes" className="input" placeholder={t("description")} />
          <div className="flex flex-wrap gap-2"><input name="refund" type="number" min="0" step="any" className="input w-52" placeholder={t("supplierRefund")} /><select name="financialAccountId" className="input w-48">{purchaseOrder.accounts.map(account => <option key={account.id} value={account.id}>{account.name}</option>)}</select></div>
          <button className="btn" disabled={pending}>{t("createReturn")}</button></form>
        <ul className="divide-y divide-border text-sm">{returns.map(row => <li key={row.id} className="flex justify-between py-2"><span>{row.number} · {row.date} · {row.lines}</span><span>{money(row.value)}</span></li>)}</ul></section>)}

    <div className="grid md:grid-cols-2 gap-4">
      <section className="card space-y-3"><h2 className="font-semibold">{t("u_supplier_payments")}</h2>
        {payable && flags.canCreate && <form className="flex flex-wrap gap-2" onSubmit={event => { const { f: formElement, v: values } = eventValue(event); run(async () => { const result = await payPurchase({ orderId: purchaseOrder.id, ...values }); if (result.ok) formElement.reset(); return result; }); }}>
          <AccountSelect /><input name="amount" type="number" step="any" min="0" required placeholder={t("u_amount")} className="input w-32" /><input name="reference" placeholder={t("u_reference")} className="input w-32" /><button className="btn" disabled={pending}>{t("u_paid_2")}</button></form>}
        <ul className="text-sm divide-y divide-border">{purchaseOrder.payments.map(payment => <li key={payment.id} className="py-2 flex justify-between"><span>{payment.date} · {payment.account}{payment.reference && ` · ${payment.reference}`}</span><span>{money(payment.amount)}</span></li>)}
          {purchaseOrder.payments.length === 0 && <li className="py-2 text-sub">{t("u_no_payments")}</li>}</ul></section>
      <section className="card space-y-3"><h2 className="font-semibold">{t("u_purchase_costs_transport_customs")}</h2>
        {expensable && flags.canCreate && <form className="flex flex-wrap gap-2" onSubmit={event => { const { f: formElement, v: values } = eventValue(event); run(async () => { const purchaseExpense = await addPurchaseExpense({ orderId: purchaseOrder.id, ...values }); if (purchaseExpense.ok) formElement.reset(); return purchaseExpense; }); }}>
          <input name="description" required placeholder={t("u_description")} className="input w-40" /><AccountSelect /><input name="amount" type="number" step="any" min="0" required placeholder={t("u_amount")} className="input w-28" /><button className="btn" disabled={pending}>{t("u_add")}</button></form>}
        <ul className="text-sm divide-y divide-border">{purchaseOrder.expenses.map(expense => <li key={expense.id} className="py-2 flex justify-between"><span>{expense.date} · {expense.description} · {expense.account}</span><span>{money(expense.amount)}</span></li>)}
          {purchaseOrder.expenses.length === 0 && <li className="py-2 text-sub">{t("u_no_expenses")}</li>}</ul>
        <p className="text-xs text-sub">{t("u_costs_are_spread_over_the_goods_")}</p></section></div>
    <AttachmentsPanel entity="PurchaseOrder" entityId={purchaseOrder.id} />
  {promptEl}</main>);
}
