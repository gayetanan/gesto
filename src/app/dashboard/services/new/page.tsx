import NoAccess from "@/components/no-access";
import { serviceCatalog } from "@/actions/services";
import InvoiceClient from "./invoice-client";
/** Paj nouvo fakti sèvis. */
export default async function NewInvoice() {
  try { return <InvoiceClient data={await serviceCatalog()} />; } catch (error: any) { return <NoAccess e={error} />; }
}
