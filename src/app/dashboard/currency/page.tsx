import { currencyData } from "@/actions/currency";
import NoAccess from "@/components/no-access";
import Client from "./client";
/** Paj deviz. */
export default async function Page() { try { return <Client d={await currencyData()} />; } catch (error: any) { return <NoAccess e={error} />; } }
