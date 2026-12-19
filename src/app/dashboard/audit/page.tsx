import { AppError } from "@/lib/app-error";
import { auditQuery } from "@/actions/audit";
import NoAccess from "@/components/no-access";
import Client from "./client";
/** Paj odit: premye paj rezilta. */
export default async function Page() { const result = await auditQuery({}); if (!result.ok) return <NoAccess e={new AppError(result.errors[0]?.message ?? "errServer")} />; return <Client first={result.data} />; }
