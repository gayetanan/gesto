import NoAccess from "@/components/no-access";
import { dataMeta } from "@/actions/data";
import Client from "./client";
/** Paj enpòte/ekspòte. */
export default async function Page() { try { return <Client meta={await dataMeta()} />; } catch (error: any) { return <NoAccess e={error} />; } }
