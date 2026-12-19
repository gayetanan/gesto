import NoAccess from "@/components/no-access";
import { listInventory } from "@/actions/inventory";
import InventoryClient from "./inventory-client";
/** Paj envantè pou depo ki chwazi a. */
export default async function InventoryPage({ searchParams }: { searchParams: Promise<{ wh?: string }> }) {
  const { wh: warehouse } = await searchParams; let data;
  try { data = await listInventory(warehouse); } catch (error: any) { return <NoAccess e={error} />; }
  return <InventoryClient data={data} />;
}
