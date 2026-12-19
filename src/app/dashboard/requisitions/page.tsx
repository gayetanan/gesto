import { requisitionsData } from "@/actions/requisitions";
import NoAccess from "@/components/no-access";
import Client from "./client";
/** Paj demann acha. */
export default async function Page() { try { return <Client d={await requisitionsData()} />; } catch (error: any) { return <NoAccess e={error} />; } }
