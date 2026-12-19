import NoAccess from "@/components/no-access";
import { expensesData } from "@/actions/finance";
import Client from "./client";
/** Paj depans. */
export default async function Page() { try { return <Client d={await expensesData()} />; } catch (error: any) { return <NoAccess e={error} />; } }
