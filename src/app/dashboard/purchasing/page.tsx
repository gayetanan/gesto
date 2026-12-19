import NoAccess from "@/components/no-access";
import { listPurchaseOrders, poFormData } from "@/actions/purchasing";
import PurchasingClient from "./purchasing-client";
/** Paj lis PO ak fòm kreyasyon (si itilizatè a ka kreye). */
export default async function PurchasingPage() {
  try {
    const list = await listPurchaseOrders();
    const form = list.canCreate ? await poFormData() : null;
    return <PurchasingClient list={list} form={form} />;
  } catch (error: any) { return <NoAccess e={error} />; }
}
