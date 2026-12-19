import NoAccess from "@/components/no-access";
import { getServiceOrder } from "@/actions/services";
import OrderClient from "./order-client";
/** Paj detay kòmand sèvis. */
export default async function ServiceOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try { return <OrderClient o={await getServiceOrder(id)} />; } catch (error: any) { return <NoAccess e={error} />; }
}
