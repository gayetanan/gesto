import NoAccess from "@/components/no-access";
import { debtsData } from "@/actions/finance";
import Client from "./client";
/** Paj dèt. */
export default async function Page() { try { return <Client d={await debtsData()} />; } catch (error: any) { return <NoAccess e={error} />; } }
