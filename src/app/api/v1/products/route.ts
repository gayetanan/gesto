import { db } from "@/lib/db";
import { authenticateApi, jsonError, pageParams } from "@/lib/apikeys";
/** API piblik: lis pwodui ak pri/stock. */
export async function GET(req: Request) {
  const apiAuth = await authenticateApi(req, "products:read"); if ("error" in apiAuth) return apiAuth.error;
  try {
    const { limit, cursor } = pageParams(new URL(req.url));
    const rows = await db.product.findMany({ where: { businessId: apiAuth.key.businessId }, orderBy: { id: "asc" }, take: limit + 1, ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}), include: { category: true } });
    const data = rows.slice(0, limit).map(product => ({ id: product.id, name: product.name, sku: product.sku, barcode: product.barcode, category: product.category?.name ?? null, selling_price: product.sellingPrice.toString(), unit: product.unit, active: product.active }));
    return Response.json({ data, next_cursor: rows.length > limit ? data[data.length - 1].id : null });
  } catch { return jsonError(400, "bad_request", "Invalid cursor"); }
}
