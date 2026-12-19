import { accountingData } from "@/actions/accounting";
import NoAccess from "@/components/no-access";
import Client from "./client";
/** Paj kontablite: chaje done yo sou sèvè a. */
export default async function Page() { try { return <Client d={await accountingData()} />; } catch (error: any) { return <NoAccess e={error} />; } }
