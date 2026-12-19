import { db } from "@/lib/db";
import { authenticateApi, jsonError } from "@/lib/apikeys";
/** API piblik: detay yon kòmand. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const apiAuth = await authenticateApi(req, "orders:read"); if ("error" in apiAuth) return apiAuth.error; const { id } = await params;
  const order = await db.order.findFirst({ where: { id, businessId: apiAuth.key.businessId }, include: { items: true, payments: true } }); if (!order) return jsonError(404, "not_found", "Order not found");
  return Response.json({ data: { id: order.id, number: order.number, status: order.status, payment_status: order.paymentStatus, subtotal: order.subtotal.toString(), discount: order.discount.toString(), total: order.total.toString(), paid: order.paid.toString(), currency: order.currency, customer_id: order.customerId, created_at: order.createdAt.toISOString(),
    items: order.items.map(i => ({ id: i.id, kind: i.kind, description: i.description, quantity: i.quantity.toString(), unit_price: i.unitPrice.toString(), total: i.total.toString() })), payments: order.payments.map(payment => ({ id: payment.id, amount: payment.amount.toString(), currency: payment.currency, date: payment.date.toISOString() })) } });
}
