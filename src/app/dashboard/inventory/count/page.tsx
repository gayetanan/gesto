import { countSheet } from "@/actions/inventory";
import NoAccess from "@/components/no-access";
import Client from "./client";
/** Paj konte stock fizik pou yon depo. */
export default async function Page({ searchParams }: { searchParams: Promise<{ wh?: string }> }) {
  const { wh: warehouse } = await searchParams; try { return <Client d={await countSheet(warehouse)} />; } catch (error: any) { return <NoAccess e={error} />; }
}
