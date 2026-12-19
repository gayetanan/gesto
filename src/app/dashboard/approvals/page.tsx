import { approvalsData } from "@/actions/approvals";
import NoAccess from "@/components/no-access";
import Client from "./client";
/** Paj apwobasyon: chaje demann yo dapre vi (a fè, pa m, istorik) ak tip. */
export default async function Page({ searchParams }: { searchParams: Promise<{ view?: string; type?: string }> }) {
  const query = await searchParams;
  try { return <Client d={await approvalsData({ view: ["todo", "mine", "history"].includes(query.view ?? "") ? query.view : "todo", type: query.type || undefined })} />; } catch (error: any) { return <NoAccess e={error} />; }
}
