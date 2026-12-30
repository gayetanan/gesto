// "use server";
// import { z } from "zod";
// import { revalidatePath } from "next/cache";
// import { db } from "@/lib/db";
// import { getRequestContext } from "@/lib/context";
// import { safe } from "@/lib/safe";
// import { audit } from "@/lib/audit";
// import { emitEvent } from "@/lib/webhooks";

// const opt = z.string().trim().optional().transform(value => value || null), day = (date: Date) => date.toISOString().slice(0, 10);
// /** Lis kliyan yo ak total acha/balans yo. */
// export async function customersData() {
//   const context = await getRequestContext("sales:read"), branch = context.member.branchId ? { branchId: context.member.branchId } : {};
//   const [rows, orderTotals] = await Promise.all([db.customer.findMany({ where: { businessId: context.businessId }, orderBy: { name: "asc" }, take: 1000 }),
//     db.order.groupBy({ by: ["customerId"], where: { businessId: context.businessId, status: { not: "CANCELLED" }, customerId: { not: null }, ...branch }, _sum: { total: true, paid: true }, _count: { _all: true } })]);
//   const totalsByCustomer = new Map(orderTotals.map(total => [total.customerId, total]));
//   return { currency: context.business.primaryCurrency, flags: { create: context.perms.has("sales:create"), update: context.perms.has("sales:update") },
//     rows: rows.map(customer => { const totals = totalsByCustomer.get(customer.id); return { id: customer.id, name: customer.name, email: customer.email ?? "", phone: customer.phone ?? "", address: customer.address ?? "", type: customer.type, orders: totals?._count._all ?? 0, total: Number(totals?._sum.total ?? 0), balance: Number(totals?._sum.total ?? 0) - Number(totals?._sum.paid ?? 0) }; }) };
// }
// /** Kreye oswa modifye yon kliyan. */
// export async function saveCustomer(input: unknown) {
//   return safe(async () => {
//     const dataValue = z.object({ id: z.string().optional(), name: z.string().trim().min(2).max(120), email: z.union([z.email(), z.literal("")]).optional().transform(value => value || null), phone: opt, address: opt, type: z.string().trim().max(30).default("RETAIL") }).parse(input);
//     const context = await getRequestContext(dataValue.id ? "sales:update" : "sales:create"), { id, ...data } = dataValue;
//     await db.$transaction(async tx => { if (id) { await tx.customer.findFirstOrThrow({ where: { id, businessId: context.businessId } }); await tx.customer.update({ where: { id }, data }); await audit(tx, context, "CUSTOMER_UPDATE", "Customer", id, dataValue); }
//       else { const customer = await tx.customer.create({ data: { ...data, businessId: context.businessId } }); await audit(tx, context, "CUSTOMER_CREATE", "Customer", customer.id, dataValue); } });
//     if (!id) await emitEvent(context.businessId, "customer.created", { name: data.name }); revalidatePath("/dashboard/customers");
//   });
// }
// /** Istorik kòmand yon kliyan. */
// export async function customerOrders(id: string) {
//   const context = await getRequestContext("sales:read"), branch = context.member.branchId ? { branchId: context.member.branchId } : {};
//   await db.customer.findFirstOrThrow({ where: { id, businessId: context.businessId } });
//   return (await db.order.findMany({ where: { businessId: context.businessId, customerId: id, ...branch }, orderBy: { createdAt: "desc" }, take: 30 })).map(order => ({ id: order.id, number: order.number, date: day(order.createdAt), total: Number(order.total), paid: Number(order.paid), status: order.paymentStatus, currency: order.currency }));
// }
// /** Lis founisè yo ak total PO yo. */
// export async function suppliersData() {
//   const context = await getRequestContext("purchasing:read"), branch = context.member.branchId ? { branchId: context.member.branchId } : {};
//   const [rows, pos] = await Promise.all([db.supplier.findMany({ where: { businessId: context.businessId }, orderBy: { name: "asc" }, take: 1000 }), db.purchaseOrder.findMany({ where: { businessId: context.businessId, status: { not: "CANCELLED" }, ...branch }, select: { supplierId: true, currency: true, receivedValue: true, paid: true } })]);
//   return { flags: { create: context.perms.has("purchasing:create"), update: context.perms.has("purchasing:update") },
//     rows: rows.map(supplier => { const mine = pos.filter(purchaseOrder => purchaseOrder.supplierId === supplier.id), by = new Map<string, number>(); for (const balance of mine) by.set(balance.currency, (by.get(balance.currency) ?? 0) + Number(balance.receivedValue) - Number(balance.paid));
//       return { id: supplier.id, name: supplier.name, email: supplier.email ?? "", phone: supplier.phone ?? "", address: supplier.address ?? "", taxId: supplier.taxId ?? "", contact: supplier.contact ?? "", notes: supplier.notes ?? "", orders: mine.length, balances: [...by].filter(([, amount]) => Math.abs(amount) > 0.004).map(([currency, amount]) => ({ currency, amount })) }; }) };
// }
// /** Kreye oswa modifye yon founisè. */
// export async function saveSupplier(input: unknown) {
//   return safe(async () => {
//     const dataValue = z.object({ id: z.string().optional(), name: z.string().trim().min(2).max(120), email: z.union([z.email(), z.literal("")]).optional().transform(value => value || null), phone: opt, address: opt, taxId: opt, contact: opt, notes: opt }).parse(input);
//     const context = await getRequestContext(dataValue.id ? "purchasing:update" : "purchasing:create"), { id, ...data } = dataValue;
//     await db.$transaction(async tx => { if (id) { await tx.supplier.findFirstOrThrow({ where: { id, businessId: context.businessId } }); await tx.supplier.update({ where: { id }, data }); await audit(tx, context, "SUPPLIER_UPDATE", "Supplier", id, dataValue); }
//       else { const supplier = await tx.supplier.create({ data: { ...data, businessId: context.businessId } }); await audit(tx, context, "SUPPLIER_CREATE", "Supplier", supplier.id, dataValue); } });
//     revalidatePath("/dashboard/suppliers");
//   });
// }
// /** Istorik PO yon founisè. */
// export async function supplierOrders(id: string) {
//   const context = await getRequestContext("purchasing:read"), branch = context.member.branchId ? { branchId: context.member.branchId } : {};
//   await db.supplier.findFirstOrThrow({ where: { id, businessId: context.businessId } });
//   return (await db.purchaseOrder.findMany({ where: { businessId: context.businessId, supplierId: id, ...branch }, orderBy: { createdAt: "desc" }, take: 30 })).map(order => ({ id: order.id, number: order.number, date: day(order.createdAt), total: Number(order.total), paid: Number(order.paid), status: order.status, currency: order.currency }));
// }
