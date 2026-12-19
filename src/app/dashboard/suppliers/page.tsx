import { suppliersData } from "@/actions/parties";
import NoAccess from "@/components/no-access";
import Client from "./client";
/** Paj founisè. */
export default async function Page() { try { return <Client d={await suppliersData()} />; } catch (error: any) { return <NoAccess e={error} />; } }
