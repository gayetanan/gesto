import NoAccess from "@/components/no-access";
import { branchesMeta } from "@/actions/branches";
import Client from "./client";
/** Paj filyal yo. */
export default async function Page() { try { return <Client meta={await branchesMeta()} />; } catch (error: any) { return <NoAccess e={error} />; } }
