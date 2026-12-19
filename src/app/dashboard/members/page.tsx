import { membersData } from "@/actions/members";
import NoAccess from "@/components/no-access";
import Client from "./client";
/** Paj manm. */
export default async function Page() { try { return <Client d={await membersData()} />; } catch (error: any) { return <NoAccess e={error} />; } }
