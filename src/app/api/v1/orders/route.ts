import { db } from "@/lib/db";
import { authenticateApi, jsonError, pageParams } from "@/lib/apikeys";
const orderOut = (order: { id: string; number: string; status: string; paymentStatus: string; total: unknown; paid: unknown; currency: string; customerId: string | null; createdAt: Date }) =>
  ({ id: order.id, number: order.number, status: order.status, payment_status: order.paymentStatus, total: String(order.total), paid: String(order.paid), currency: order.currency, customer_id: order.customerId, created_at: order.createdAt.toISOString() });
/** API piblik: lis kòmand yo. */
export async function GET(req: Request) {
  const apiAuth = await authenticateApi(req, "orders:read"); if ("error" in apiAuth) return apiAuth.error;
  try {
    const url = new URL(req.url), { limit, cursor } = pageParams(url), status = url.searchParams.get("status") ?? undefined;
    const rows = await db.order.findMany({ where: { businessId: apiAuth.key.businessId, ...(status ? { status } : {}) }, orderBy: { id: "asc" }, take: limit + 1, ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}) });
    const data = rows.slice(0, limit).map(orderOut); return Response.json({ data, next_cursor: rows.length > limit ? data[data.length - 1].id : null });
  } catch { return jsonError(400, "bad_request", "Invalid cursor"); }
}
