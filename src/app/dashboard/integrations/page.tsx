import { integrationsData } from "@/actions/integrations";
import NoAccess from "@/components/no-access";
import Client from "./client";
/** Paj entegrasyon. */
export default async function Page() { try { return <Client d={await integrationsData()} />; } catch (error: any) { return <NoAccess e={error} />; } }
