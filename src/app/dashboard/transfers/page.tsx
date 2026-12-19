import NoAccess from "@/components/no-access";
import { transfersData } from "@/actions/finance";
import Client from "./client";
/** Paj transfè. */
export default async function Page() { try { return <Client d={await transfersData()} />; } catch (error: any) { return <NoAccess e={error} />; } }
