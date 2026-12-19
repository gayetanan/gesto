import { warehousesData } from "@/actions/warehouses";
import NoAccess from "@/components/no-access";
import Client from "./client";
/** Paj depo. */
export default async function Page() { try { return <Client d={await warehousesData()} />; } catch (error: any) { return <NoAccess e={error} />; } }
