import NoAccess from "@/components/no-access";
import { posCatalog } from "@/actions/pos";
import PosClient from "./pos-client";
/** Paj POS pwodui. */
export default async function PosPage() {
  let data;
  try { data = await posCatalog(); } catch (error: any) { return <NoAccess e={error} />; }
  return <PosClient data={data} />;
}
