import { AppError } from "@/lib/app-error";
import { historyMeta, stockHistory } from "@/actions/stockhistory";
import NoAccess from "@/components/no-access";
import Client from "./client";
/** Paj istorik stock: chaje filtè ak premye paj. */
export default async function Page({ searchParams }: { searchParams: Promise<{ productId?: string; warehouseId?: string }> }) {
  const query = await searchParams;
  try { const meta = await historyMeta(), first = await stockHistory({ productId: query.productId, warehouseId: query.warehouseId }); if (!first.ok) throw new AppError(first.errors[0]?.message ?? "errServer");
    return <Client meta={meta} first={first.data} initial={{ productId: query.productId ?? "", warehouseId: query.warehouseId ?? "" }} />; }
  catch (error: any) { return <NoAccess e={error} />; }
}
