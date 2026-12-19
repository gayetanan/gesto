import { getPurchaseOrder, purchaseReturnsOf } from "@/actions/purchasing";
import NoAccess from "@/components/no-access";
import PoClient from "./po-client";
/** Paj detay yon PO ak retou founisè li yo. */
export default async function PoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try { const [purchaseOrder, returns] = await Promise.all([getPurchaseOrder(id), purchaseReturnsOf(id)]); return <PoClient po={purchaseOrder} returns={returns} />; }
  catch (error: any) { return <NoAccess e={error} />; }
}
