import { notFound } from "next/navigation";
import { getTranslate } from "@/i18n/server";
import { db } from "@/lib/db";
import NoAccess from "@/components/no-access";
import AutoPrint from "@/components/auto-print";
import { getDocumentContext, emailHistory } from "@/actions/documents";
import { loadSaleDocument } from "@/lib/documents";
import Actions from "./actions";

/** Professional Letter (8.5 × 11 in) invoice: print, PDF download, email. */
export default async function Invoice({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ auto?: string }> }) {
  const { translate: t, money, date } = await getTranslate(), { id } = await params, query = await searchParams; let context;
  try { context = await getDocumentContext(); } catch (error: any) { return <NoAccess e={error} />; }
  const saleDocument = await loadSaleDocument(db, { businessId: context.businessId, orderId: id, userId: context.userId, branchId: context.member.branchId }); if (!saleDocument) notFound();
  const prefs = saleDocument.prefs, hist = await emailHistory(id), moneyValue = (amount: number) => money(amount);
  return (<main className="flex flex-col items-center gap-4 p-4">
    <style>{`@media print{@page{size:letter;margin:0.5in}body{margin:0}.sheet{box-shadow:none!important;border:0!important;width:auto!important;min-height:0!important;padding:0!important}}`}</style><AutoPrint on={query.auto === "1"} />
    <Actions id={saleDocument.id} number={saleDocument.invoiceNumber} email={saleDocument.customer?.email ?? ""} history={hist} />
    <article className="sheet w-full max-w-[8.5in] space-y-6 border border-border bg-white p-10 text-sm text-black shadow-sm" style={{ minHeight: "11in" }}>
      <header className="flex justify-between gap-6"><div className="flex gap-4">{prefs.showLogo && saleDocument.business.hasLogo && /* eslint-disable-next-line @next/next/no-img-element */ <img src={`/api/business-logo/${saleDocument.business.id}`} alt="" className="max-h-16 max-w-40 object-contain" />}
        <div><p className="text-xl font-bold">{saleDocument.business.name}</p>{[saleDocument.business.address, [saleDocument.business.phone, saleDocument.business.email].filter(Boolean).join(" · "), saleDocument.business.taxId && `${t("taxId")}: ${saleDocument.business.taxId}`].filter(Boolean).map((text, index) => <p key={index} className="text-neutral-500">{text}</p>)}</div></div>
        <div className="text-right"><p className="text-2xl font-bold uppercase tracking-wide">{t("inv_invoice")}</p><table className="ml-auto mt-2"><tbody>{[[t("inv_number"), saleDocument.invoiceNumber], [t("date"), date(saleDocument.date)], [t("dueDate"), date(saleDocument.dueDate)]].map(([key, value]) => <tr key={key}><td className="pr-3 text-neutral-500">{key}</td><td className="font-semibold">{value}</td></tr>)}</tbody></table></div></header>
      {saleDocument.customer && <section><p className="text-xs font-semibold uppercase text-neutral-500">{t("inv_billTo")}</p><p className="font-semibold">{saleDocument.customer.name}</p>{[saleDocument.customer.address, saleDocument.customer.phone, prefs.showCustomerEmail ? saleDocument.customer.email : ""].filter(Boolean).map((text, index) => <p key={index} className="text-neutral-600">{text}</p>)}</section>}
      <table className="w-full"><thead className="bg-neutral-100 text-left"><tr><th className="p-2">{t("description")}</th><th className="p-2 text-right">{t("qty")}</th><th className="p-2 text-right">{t("inv_unitPrice")}</th><th className="p-2 text-right">{t("u_discount")}</th><th className="p-2 text-right">{t("amount")}</th></tr></thead>
        <tbody>{saleDocument.items.map((i, index) => <tr key={index} className="border-b border-neutral-200"><td className="p-2">{i.description}</td><td className="p-2 text-right">{i.qty}</td><td className="p-2 text-right">{moneyValue(i.unitPrice)}</td><td className="p-2 text-right">{i.discount ? moneyValue(i.discount) : "–"}</td><td className="p-2 text-right">{moneyValue(i.total)}</td></tr>)}</tbody></table>
      <section className="ml-auto w-72 space-y-1">{[[t("u_subtotal"), moneyValue(saleDocument.subtotal)], ...(saleDocument.discount ? [[t("u_discount"), `-${moneyValue(saleDocument.discount)}`]] : []), ...(saleDocument.tax ? [[t("inv_tax"), moneyValue(saleDocument.tax)]] : [])].map(([key, value]) => <div key={key} className="flex justify-between"><span>{key}</span><span>{value}</span></div>)}
        <div className="flex justify-between border-t border-neutral-300 pt-1 text-base font-bold"><span>{t("total")} {saleDocument.currency}</span><span>{moneyValue(saleDocument.total)}</span></div><div className="flex justify-between"><span>{t("paid")}</span><span>{moneyValue(saleDocument.paid)}</span></div><div className="flex justify-between font-bold"><span>{t("inv_balance")}</span><span>{money(saleDocument.balance, saleDocument.currency)}</span></div></section>
      {prefs.showPaymentHistory && saleDocument.payments.length > 0 && <section><p className="font-semibold">{t("inv_payments")}</p>{saleDocument.payments.map((payment, index) => <p key={index} className="text-neutral-600">{date(payment.date)} · {payment.account}{payment.reference && ` · ${payment.reference}`} · {moneyValue(payment.amount)}</p>)}</section>}
      {saleDocument.notes && <section><p className="font-semibold">{t("notes")}</p><p className="whitespace-pre-line text-neutral-600">{saleDocument.notes}</p></section>}
      {prefs.invoiceTerms && <section><p className="font-semibold">{t("inv_terms")}</p><p className="whitespace-pre-line text-neutral-600">{prefs.invoiceTerms}</p></section>}
      <footer className="flex items-end justify-between pt-12"><p className="text-neutral-500">{prefs.receiptFooter}</p><div className="w-56 border-t border-neutral-400 pt-1 text-center text-neutral-500">{prefs.signatureLabel}</div></footer>
    </article></main>);
}
