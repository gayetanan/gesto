import NoAccess from "@/components/no-access";
import { assetsData } from "@/actions/finance";
import Client from "./client";
/** Paj byen yo. */
export default async function Page() { try { return <Client d={await assetsData()} />; } catch (error: any) { return <NoAccess e={error} />; } }
