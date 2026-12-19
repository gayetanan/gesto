import NoAccess from "@/components/no-access";
import { listServiceOrders, serviceAdminList } from "@/actions/services";
import ServicesClient from "./services-client";
/** Paj lis kòmand sèvis (+ katalòg si itilizatè a ka jere l). */
export default async function ServicesPage() {
  try { const list = await listServiceOrders(); return <ServicesClient list={list} catalog={list.canCatalog ? await serviceAdminList() : null} />; }
  catch (error: any) { return <NoAccess e={error} />; }
}
