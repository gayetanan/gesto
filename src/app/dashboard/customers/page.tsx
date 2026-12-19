import { customersData } from "@/actions/parties";
import NoAccess from "@/components/no-access";
import Client from "./client";
/** Paj kliyan. */
export default async function Page() { try { return <Client d={await customersData()} />; } catch (error: any) { return <NoAccess e={error} />; } }
