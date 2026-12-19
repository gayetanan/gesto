import NoAccess from "@/components/no-access";
import { returnsList } from "@/actions/refunds";
import Client from "./client";
/** Paj retou lavant. */
export default async function Page() { try { return <Client list={await returnsList()} />; } catch (error: any) { return <NoAccess e={error} />; } }
