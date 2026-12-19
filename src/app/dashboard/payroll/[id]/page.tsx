import { getRun } from "@/actions/payroll";
import NoAccess from "@/components/no-access";
import Client from "./client";
/** Paj detay pewòl. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; try { return <Client r={await getRun(id)} />; } catch (error: any) { return <NoAccess e={error} />; } }
