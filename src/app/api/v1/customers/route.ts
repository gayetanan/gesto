import { z } from "zod";
import { db } from "@/lib/db";
import { authenticateApi, jsonError, pageParams } from "@/lib/apikeys";
import { emitEvent } from "@/lib/webhooks";
const out = (customer: { id: string; name: string; email: string | null; phone: string | null; address: string | null; type: string }) => ({ id: customer.id, name: customer.name, email: customer.email, phone: customer.phone, address: customer.address, type: customer.type });
/** API piblik: lis kliyan (kle API ak dwa customers:read). */
export async function GET(req: Request) {
  const apiAuth = await authenticateApi(req, "customers:read"); if ("error" in apiAuth) return apiAuth.error;
  try {
    const { limit, cursor } = pageParams(new URL(req.url));
    const rows = await db.customer.findMany({ where: { businessId: apiAuth.key.businessId }, orderBy: { id: "asc" }, take: limit + 1, ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}) });
    const data = rows.slice(0, limit).map(out); return Response.json({ data, next_cursor: rows.length > limit ? data[data.length - 1].id : null });
  } catch { return jsonError(400, "bad_request", "Invalid cursor"); }
}
/** API piblik: kreye yon kliyan (kle API ak dwa customers:write). */
export async function POST(req: Request) {
  const apiAuth = await authenticateApi(req, "customers:write"); if ("error" in apiAuth) return apiAuth.error;
  const parsed = z.object({ name: z.string().min(2).max(120), email: z.email().optional(), phone: z.string().max(40).optional(), address: z.string().max(200).optional() }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(422, "validation_error", parsed.error.issues.map(i => `${i.path.join(".")}: ${i.message}`).join("; "));
  const customer = await db.customer.create({ data: { businessId: apiAuth.key.businessId, ...parsed.data } });
  await emitEvent(apiAuth.key.businessId, "customer.created", out(customer)); return Response.json({ data: out(customer) }, { status: 201 });
}
