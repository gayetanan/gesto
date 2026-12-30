// "use server";
// import { z } from "zod";
// import { revalidatePath } from "next/cache";
// import { db } from "@/lib/db";
// import { getRequestContext } from "@/lib/context";
// import { safe } from "@/lib/safe";
// import { audit } from "@/lib/audit";
// import { processReturn, returnedQty } from "@/lib/refunds";
// import { getPolicy, dryRun, requestApproval } from "@/lib/approvals";
// import { needsApproval, APPROVAL_TYPES } from "@/lib/approvalpolicy";
// import { cashAccountScope } from "@/lib/cashaccess";


// /** Chèche yon kòmand pa nimewo li pou fè yon retou. */
// export async function findOrderForReturn(number: string) {
//   return safe(async () => {
//     const context = await getRequestContext("sales:refund");
//     const order = await db.order.findFirst({ where: { businessId: context.businessId, number: number.trim().toUpperCase(), ...(context.member.branchId ? { branchId: context.member.branchId } : {}) }, include: { items: true, customer: true } });
//     if (!order) throw new Error("Order not found");
//     const done = await returnedQty(db, order.id);
//     const accounts = (await db.financialAccount.findMany({ where: { businessId: context.businessId, currency: order.currency, active: true, ...cashAccountScope(order.branchId) } })).map(account => ({ id: account.id, name: account.name }));
//     return { id: order.id, number: order.number, customer: order.customer?.name ?? "Anonim", currency: order.currency, total: Number(order.total), paid: Number(order.paid), status: order.paymentStatus, accounts,
//       items: order.items.filter(i => i.kind === "PRODUCT").map(i => ({ id: i.id, name: i.description ?? "", unit: Number(i.total) / Number(i.quantity), remaining: Number(i.quantity) - (done.get(i.id) ?? 0) })) };
//   });
// }
// /** Lis dènye retou lavant yo. */
// export async function returnsList() {
//   const context = await getRequestContext("sales:refund");
//   const rows = await db.salesReturn.findMany({ where: { businessId: context.businessId }, orderBy: { createdAt: "desc" }, take: 50 });
//   const orders = new Map((await db.order.findMany({ where: { id: { in: rows.map(refund => refund.orderId) } } })).map(order => [order.id, order.number]));
//   const refunds = await db.refund.findMany({ where: { businessId: context.businessId, orderId: { in: rows.map(refund => refund.orderId) } } });
//   return rows.map(refundValue => ({ id: refundValue.id, order: orders.get(refundValue.orderId) ?? "", date: refundValue.createdAt.toISOString().slice(0, 10), restock: refundValue.restock, refunded: refunds.filter(refund => refund.orderId === refundValue.orderId).reduce((total, refund) => total + Number(refund.amount), 0) }));
// }
// /** Trete yon retou lavant: stock retounen, ranbousman kliyan, antre envès; ka bezwen apwobasyon. */
// export async function processReturnAction(input: unknown) {
//   return safe(async () => {
//     const context = await getRequestContext("sales:refund");
//     const data = z.object({ orderId: z.string(), reason: z.string().optional(), refundAmount: z.coerce.number().min(0).default(0), financialAccountId: z.string().optional(),
//       items: z.array(z.object({ orderItemId: z.string(), qty: z.coerce.number().positive(), restock: z.boolean() })).min(1) }).parse(input);
//     const order = await db.order.findFirstOrThrow({ where: { id: data.orderId, businessId: context.businessId } });
//     if (context.member.branchId && order.branchId !== context.member.branchId) throw new Error("FORBIDDEN_BRANCH");
//     const policy = await getPolicy(db, context.businessId), can = context.perms.has(APPROVAL_TYPES.SALES_RETURN.perm);
//     if (needsApproval("SALES_RETURN", policy, data.refundAmount, can)) {
//       const simulation = await dryRun(db, tx => processReturn(tx, { ...data, businessId: context.businessId, userId: context.userId })); // validates quantities, refundable amount, accounts
//       const approvalRequest = await db.$transaction(tx => requestApproval(tx, { businessId: context.businessId, branchId: order.branchId, type: "SALES_RETURN", entityId: order.id, payload: data, requestedBy: context.userId, reason: data.reason,
//         summary: `Return ${order.number}: ${data.items.length} line(s), net ${Number(simulation.net).toFixed(2)}, cash refund ${data.refundAmount.toFixed(2)} ${order.currency}`, amount: data.refundAmount || Number(simulation.net), currency: order.currency }));
//       revalidatePath("/dashboard/approvals"); return { pending: true as const, approvalId: approvalRequest.id, net: 0, refunded: 0 };
//     }
//     const resultValue = await db.$transaction(async tx => { const result = await processReturn(tx, { ...data, businessId: context.businessId, userId: context.userId }); await audit(tx, context, "SALES_RETURN", "Order", data.orderId, { net: result.net.toString(), refunded: result.refunded }, data.reason); return result; }, { timeout: 30000 });
//     revalidatePath("/dashboard/refunds"); revalidatePath("/dashboard/inventory"); return { net: Number(resultValue.net), refunded: resultValue.refunded };
//   });
// }
