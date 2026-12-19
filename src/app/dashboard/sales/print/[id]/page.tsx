import { redirect, notFound } from "next/navigation";
import { db } from "@/lib/db";
import NoAccess from "@/components/no-access";
import { getDocumentContext } from "@/actions/documents";
import { loadSaleDocument } from "@/lib/documents";
/** After a sale: opens the document type the cashier prefers (80mm receipt or Letter invoice), with auto print if enabled. */
export default async function Print({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; let context;
  try { context = await getDocumentContext(); } catch (error: any) { return <NoAccess e={error} />; }
  const doc = await loadSaleDocument(db, { businessId: context.businessId, orderId: id, userId: context.userId, branchId: context.member.branchId }); if (!doc) notFound();
  const auto = doc.prefs.autoPrint ? "?auto=1" : "";
  redirect(doc.prefs.documentType === "INVOICE" || doc.prefs.paperSize === "LETTER" ? `/dashboard/sales/invoice/${id}${auto}` : `/dashboard/pos/receipt/${id}${auto}`);
}
