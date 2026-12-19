import Link from "next/link";
import { notFound } from "next/navigation";
import { getT } from "@/i18n/server";
import { db } from "@/lib/db";
import NoAccess from "@/components/no-access";
import AutoPrint from "@/components/auto-print";
import { getDocumentContext } from "@/actions/documents";
import { loadSaleDocument } from "@/lib/documents";
import PrintButton from "./print-button";
import { cleanAmount } from "@/i18n/dict";

/** Thermal receipt (80 mm or 58 mm), driven by the user's printing preferences. */
export default async function Receipt({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ auto?: string }> }) {
  const { t, date } = await getT(), { id } = await params, query = await searchParams; let context;
  try { context = await getDocumentContext(); } catch (error: any) { return <NoAccess e={error} />; }
  const saleDocument = await loadSaleDocument(db, { businessId: context.businessId, orderId: id, userId: context.userId, branchId: context.member.branchId }); if (!saleDocument) notFound();
  const prefs = saleDocument.prefs, paperWidthMm = prefs.paperSize === "58mm" ? 58 : 80, money = (amount: number) => cleanAmount(amount).toFixed(2), TotalRow = ({ l: label, v: value, b: bold }: { l: string; v: string; b?: boolean }) => <div className={"flex justify-between gap-2 " + (bold ? "font-bold" : "")}><span>{label}</span><span>{value}</span></div>;
  return (<main className="flex flex-col items-center p-4">
    <style>{`@media print{@page{size:${paperWidthMm}mm auto;margin:0}body{margin:0}.receipt{width:${paperWidthMm - 8}mm;border:0!important}}`}</style><AutoPrint on={query.auto === "1"} />
    <div className="receipt max-w-full border border-border bg-white p-3 font-mono text-xs leading-snug text-black" style={{ width: `${paperWidthMm}mm` }}>
      {prefs.showLogo && saleDocument.business.hasLogo && /* eslint-disable-next-line @next/next/no-img-element */ <img src={`/api/business-logo/${saleDocument.business.id}`} alt="" className="mx-auto mb-1 max-h-14" />}
      <p className="text-center text-sm font-bold">{saleDocument.business.name}</p>
      <p className="text-center">{saleDocument.branch.name}{saleDocument.branch.address ? ` – ${saleDocument.branch.address}` : ""}</p>{(saleDocument.branch.phone || saleDocument.business.phone) && <p className="text-center">{saleDocument.branch.phone || saleDocument.business.phone}</p>}
      <hr className="my-2 border-dashed" />
      <p>{t("u_receipt")} {saleDocument.number}</p><p>{t("u_date")} {date(saleDocument.date)}</p>{prefs.showCashierName && <p>{t("u_cashier")} {saleDocument.cashier}</p>}
      <p>{t("u_customer")} {saleDocument.customer?.name ?? t("u_anonymous")}</p>{prefs.showCustomerEmail && saleDocument.customer?.email && <p>{saleDocument.customer.email}</p>}
      <hr className="my-2 border-dashed" />
      {saleDocument.items.map((i, index) => <div key={index} className="mb-1"><p>{i.description}</p><TotalRow l={`${i.qty} ${t("u_x")} ${money(i.unitPrice)}${i.discount ? ` (-${money(i.discount)})` : ""}`} v={money(i.total)} /></div>)}
      <hr className="my-2 border-dashed" />
      <TotalRow l={t("u_subtotal")} v={money(saleDocument.subtotal)} />{saleDocument.discount > 0 && <TotalRow l={t("u_discount")} v={`-${money(saleDocument.discount)}`} />}{saleDocument.tax > 0 && <TotalRow l={t("inv_tax")} v={money(saleDocument.tax)} />}
      <div className="text-sm"><TotalRow l={`TOTAL ${saleDocument.currency}`} v={money(saleDocument.total)} b /></div>
      <hr className="my-2 border-dashed" />
      {prefs.showPaymentHistory && saleDocument.payments.map((payment, index) => <TotalRow key={index} l={`${date(payment.date)} · ${payment.account}`} v={money(payment.amount)} />)}
      <TotalRow l={t("u_paid_2")} v={money(saleDocument.paid)} /><TotalRow l={t("u_remaining_2")} v={money(saleDocument.balance)} b />
      {prefs.receiptFooter && <p className="mt-3 whitespace-pre-line text-center">{prefs.receiptFooter}</p>}</div>
    <div className="no-print mt-2 flex flex-wrap items-center gap-3 text-sm"><PrintButton /><Link className="underline" href={`/dashboard/sales/invoice/${saleDocument.id}`}>{t("inv_letter")}</Link>{prefs.defaultPrinter && <span className="text-sub">🖨 {prefs.defaultPrinter}</span>}</div></main>);
}
