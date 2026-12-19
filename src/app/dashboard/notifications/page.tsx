import NoAccess from "@/components/no-access";
import { listNotifications } from "@/actions/notifications";
import { digestData } from "@/actions/digest";
import Client from "./client";
import DigestSection from "./digest-section";
/** Paj notifikasyon (+ rezime imèl pou admin). */
export default async function Page() {
  try { const rows = await listNotifications(); let digest = null; try { digest = await digestData(); } catch { /* only admins configure the email digest */ }
    return <>{<Client rows={rows} />}{digest && <div className="max-w-3xl px-4 pb-8 md:px-8"><DigestSection d={digest} /></div>}</>; }
  catch (error: any) { return <NoAccess e={error} />; }
}
