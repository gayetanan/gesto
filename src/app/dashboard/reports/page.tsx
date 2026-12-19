import NoAccess from "@/components/no-access";
import { reportMeta } from "@/actions/reports";
import ReportsClient from "./reports-client";
/** Paj rapò finansye. */
export default async function ReportsPage() {
  try { return <ReportsClient meta={await reportMeta()} />; } catch (error: any) { return <NoAccess e={error} />; }
}
