import { payrollData } from "@/actions/payroll";
import NoAccess from "@/components/no-access";
import Client from "./client";
/** Paj pewòl. */
export default async function Page() { try { return <Client d={await payrollData()} />; } catch (error: any) { return <NoAccess e={error} />; } }
