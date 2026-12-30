// "use server";
// import { z } from "zod";
// import { revalidatePath } from "next/cache";
// import { db } from "@/lib/db";
// import { getRequestContext } from "@/lib/context";
// import { safe } from "@/lib/safe";
// import { audit } from "@/lib/audit";
// import { createOrder, addPayment } from "@/lib/sales";
// import { notify } from "@/lib/notify";
// import { parseTaxSettings } from "@/lib/tax";
// import { emitEvent } from "@/lib/webhooks";
// import { getPolicy, dryRun, requestApproval } from "@/lib/approvals";
// import { needsApproval, APPROVAL_TYPES } from "@/lib/approvalpolicy";
// import { buildServiceItems, completeService, advanceService, cancelServiceOrder, refundServiceItem } from "@/lib/services";
// import { cashAccountScope } from "@/lib/cashaccess";

// type RequestContext = Awaited<ReturnType<typeof getRequestContext>>;
// const day = (date: Date) => date.toISOString().slice(0, 10);
// const scope = (context: RequestContext) => ({ businessId: context.businessId, ...(context.member.branchId ? { branchId: context.member.branchId } : {}) });
// /** Jwenn yon kòmand sèvis nan antrepriz/filyal itilizatè a oswa voye erè. */
// async function findServiceOrder(context: RequestContext, id: string) {
//   const order = await db.order.findFirst({ where: { id, ...scope(context), items: { some: { kind: "SERVICE" } } } });
//   if (!order) throw new Error("Service order not found"); return order;
// }
// const refresh = (id?: string) => { revalidatePath("/dashboard/services"); if (id) revalidatePath(`/dashboard/services/${id}`); revalidatePath("/dashboard/inventory"); };

// /** Lis kòmand sèvis yo. */
// export async function listServiceOrders() {
//   const context = await getRequestContext("pos_service:read");
//   const rows = await db.order.findMany({ where: { ...scope(context), items: { some: { kind: "SERVICE" } } }, include: { customer: true, items: true }, orderBy: { createdAt: "desc" }, take: 200 });
//   return { canCreate: context.perms.has("pos_service:create"), canCatalog: context.perms.has("services:create"),
//     rows: rows.map(order => ({ id: order.id, number: order.number, customer: order.customer?.name ?? "Anonim", status: order.status, paymentStatus: order.paymentStatus, total: Number(order.total), paid: Number(order.paid), currency: order.currency, date: day(order.createdAt),
//       services: order.items.filter(i => i.kind === "SERVICE").map(i => i.description).join(", ") })) };
// }

// /** Chaje katalòg POS sèvis la: sèvis, materyèl, kliyan, kont, stock. */
// export async function serviceCatalog() {
//   const context = await getRequestContext("pos_service:read");
//   const [services, products, customers, accounts, stocks] = await Promise.all([
//     db.service.findMany({ where: { businessId: context.businessId, active: true, OR: [{ branchIds: { isEmpty: true } }, { branchIds: { has: context.branchId } }] }, include: { materials: true }, orderBy: { name: "asc" } }),
//     db.product.findMany({ where: { businessId: context.businessId, active: true, children: { none: {} } }, orderBy: { name: "asc" } }),
//     db.customer.findMany({ where: { businessId: context.businessId }, orderBy: { name: "asc" }, take: 500 }),
//     db.financialAccount.findMany({ where: { businessId: context.businessId, currency: context.business.primaryCurrency, active: true, ...cashAccountScope(context.branchId) } }),
//     db.stock.findMany({ where: { warehouseId: context.warehouseId } })]);
//   const avail = new Map(stocks.map(stock => [stock.productId, Number(stock.quantity) - Number(stock.reserved)]));
//   const productNameById = new Map(products.map(product => [product.id, product.name]));
//   return { currency: context.business.primaryCurrency, tax: parseTaxSettings((await db.businessSetting.findUnique({ where: { businessId_key: { businessId: context.businessId, key: "tax" } } }))?.value), canEditPrice: context.perms.has("pos_service:update"), canCatalog: context.perms.has("services:create"),
//     services: services.map(service => ({ id: service.id, name: service.name, code: service.code, price: Number(service.defaultPrice), taxable: service.taxable, pricingType: service.pricingType, minutes: service.estimatedMinutes ?? 0, materials: service.materials.map(material => ({ productId: material.productId, name: productNameById.get(material.productId) ?? "", qty: Number(material.quantity), mode: material.mode })) })),
//     products: products.map(product => ({ id: product.id, name: product.name, available: avail.get(product.id) ?? 0 })),
//     customers: customers.map(customer => ({ id: customer.id, name: customer.name })), accounts: accounts.map(account => ({ id: account.id, name: account.name })) };
// }

// const serviceItem = z.object({ id: z.string().optional(), name: z.string().trim().min(2).max(120), code: z.string().trim().min(2).max(30), defaultPrice: z.coerce.number().min(0), category: z.string().trim().max(60).optional(), description: z.string().trim().max(500).optional(),
//   pricingType: z.enum(["FIXED", "VARIABLE"]).default("FIXED"), estimatedMinutes: z.coerce.number().int().min(0).max(100000).optional(), taxable: z.boolean().default(true), active: z.boolean().default(true), branchIds: z.array(z.string()).default([]),
//   materials: z.array(z.object({ productId: z.string(), quantity: z.coerce.number().min(0), mode: z.enum(["FIXED", "VARIABLE", "MANUAL"]) })).default([]) });
// /** Create or edit a service (category, pricing type, estimated duration, taxable, available branches, materials). */
// export async function createService(input: unknown) {
//   return safe(async () => {
//     const dataValue = serviceItem.parse(input), context = await getRequestContext(dataValue.id ? "services:update" : "services:create");
//     if (dataValue.materials.length && (await db.product.count({ where: { id: { in: dataValue.materials.map(material => material.productId) }, businessId: context.businessId, children: { none: {} } } })) !== new Set(dataValue.materials.map(material => material.productId)).size) throw new Error("Invalid material");
//     if (dataValue.branchIds.length && (await db.branch.count({ where: { id: { in: dataValue.branchIds }, businessId: context.businessId } })) !== new Set(dataValue.branchIds).size) throw new Error("Invalid branch");
//     if (await db.service.findFirst({ where: { businessId: context.businessId, code: dataValue.code, ...(dataValue.id ? { id: { not: dataValue.id } } : {}) } })) throw new Error("Service code already exists");
//     const data = { name: dataValue.name, code: dataValue.code, defaultPrice: dataValue.defaultPrice, category: dataValue.category || null, description: dataValue.description || null, pricingType: dataValue.pricingType, estimatedMinutes: dataValue.estimatedMinutes ?? null, taxable: dataValue.taxable, active: dataValue.active, branchIds: [...new Set(dataValue.branchIds)] };
//     const serviceValue = await db.$transaction(async tx => {
//       if (dataValue.id) { await tx.service.findFirstOrThrow({ where: { id: dataValue.id, businessId: context.businessId } }); await tx.serviceMaterial.deleteMany({ where: { serviceId: dataValue.id } });
//         const service = await tx.service.update({ where: { id: dataValue.id }, data: { ...data, materials: { create: dataValue.materials } } }); await audit(tx, context, "SERVICE_UPDATE", "Service", service.id, dataValue); return service; }
//       const service = await tx.service.create({ data: { ...data, businessId: context.businessId, materials: { create: dataValue.materials } } }); await audit(tx, context, "SERVICE_CREATE", "Service", service.id, dataValue); return service;
//     });
//     refresh(); return { id: serviceValue.id };
//   });
// }
// /** Full service catalog for managers (all branches, inactive included). */
// export async function serviceAdminList() {
//   const context = await getRequestContext("services:read");
//   const [rows, branches, products] = await Promise.all([db.service.findMany({ where: { businessId: context.businessId }, include: { materials: true }, orderBy: { name: "asc" } }), db.branch.findMany({ where: { businessId: context.businessId }, orderBy: { name: "asc" } }),
//     db.product.findMany({ where: { businessId: context.businessId, active: true, children: { none: {} } }, orderBy: { name: "asc" }, select: { id: true, name: true } })]);
//   const branchNameById = new Map(branches.map(branch => [branch.id, branch.name]));
//   return { canEdit: context.perms.has("services:update"), branches: branches.map(branch => ({ id: branch.id, name: branch.name })), products,
//     rows: rows.map(service => ({ id: service.id, name: service.name, code: service.code, category: service.category ?? "", description: service.description ?? "", price: Number(service.defaultPrice), pricingType: service.pricingType, minutes: service.estimatedMinutes ?? 0, taxable: service.taxable, active: service.active,
//       branchIds: service.branchIds, branchNames: service.branchIds.map(id => branchNameById.get(id) ?? "").filter(Boolean), materials: service.materials.map(material => ({ productId: material.productId, quantity: String(Number(material.quantity)), mode: material.mode })) })) };
// }

// const serviceOrderSchema = z.object({ customerId: z.string().optional(), discount: z.number().min(0).default(0), notes: z.string().optional(),
//   lines: z.array(z.object({ serviceId: z.string(), qty: z.number().positive(), unitPrice: z.number().min(0).optional(), description: z.string().optional(),
//     manual: z.array(z.object({ productId: z.string(), qty: z.number().min(0) })).optional(), extra: z.array(z.object({ productId: z.string(), qty: z.number().positive() })).optional() })).min(1),
//   payments: z.array(z.object({ financialAccountId: z.string(), amount: z.number().positive() })).default([]) });
// /** Kreye yon kòmand sèvis (fakti) ak materyèl rezève. */
// export async function createServiceOrder(input: unknown) {
//   return safe(async () => {
//     const context = await getRequestContext("pos_service:create"); const data = serviceOrderSchema.parse(input);
//     const canEdit = context.perms.has("pos_service:update");
//     if (data.discount > 0 && !canEdit) throw new Error("FORBIDDEN: discount");
//     const res = await db.$transaction(async tx => {
//       const items = await buildServiceItems(tx, { businessId: context.businessId, canEditPrice: canEdit, lines: data.lines, branchId: context.branchId });
//       if (data.discount > items.reduce((total, i) => total + i.qty * i.unitPrice, 0)) throw new Error("Discount exceeds subtotal");
//       if (data.customerId) await tx.customer.findFirstOrThrow({ where: { id: data.customerId, businessId: context.businessId } });
//       const fids = [...new Set(data.payments.map(payment => payment.financialAccountId))];
//       if ((await tx.financialAccount.count({ where: { id: { in: fids }, businessId: context.businessId } })) !== fids.length) throw new Error("Invalid payment account");
//       const tax = parseTaxSettings((await tx.businessSetting.findUnique({ where: { businessId_key: { businessId: context.businessId, key: "tax" } } }))?.value);
//       const order = await createOrder(tx, { businessId: context.businessId, branchId: context.branchId, warehouseId: context.warehouseId, cashierId: context.userId, customerId: data.customerId, currency: context.business.primaryCurrency, items, discount: data.discount, tax });
//       if (data.notes) await tx.order.update({ where: { id: order.id }, data: { notes: data.notes } });
//       for (const payment of data.payments) await addPayment(tx, { orderId: order.id, amount: payment.amount, financialAccountId: payment.financialAccountId, userId: context.userId });
//       await audit(tx, context, "SERVICE_ORDER", "Order", order.id, { number: order.number });
//       return { orderId: order.id, number: order.number };
//     }, { timeout: 30000 });
//     await emitEvent(context.businessId, "order.created", { id: res.orderId, number: res.number, channel: "pos_service" });
//     return res;
//   });
// }

// /** Chaje tout detay yon kòmand sèvis: liy, peman, kliyan. */
// export async function getServiceOrder(id: string) {
//   const context = await getRequestContext("pos_service:read"); const order = await findServiceOrder(context, id);
//   const [items, payments, customer, financialAccounts] = await Promise.all([
//     db.orderItem.findMany({ where: { orderId: id, kind: "SERVICE" }, include: { materials: true } }),
//     db.payment.findMany({ where: { orderId: id }, orderBy: { date: "desc" } }),
//     order.customerId ? db.customer.findUnique({ where: { id: order.customerId } }) : null,
//     db.financialAccount.findMany({ where: { businessId: context.businessId } })]);
//   const prods = new Map((await db.product.findMany({ where: { businessId: context.businessId } })).map(product => [product.id, product.name]));
//   const all = await db.orderItem.count({ where: { orderId: id } });
//   return { id: order.id, number: order.number, status: order.status, paymentStatus: order.paymentStatus, currency: order.currency, total: Number(order.total), paid: Number(order.paid), discount: Number(order.discount), notes: order.notes ?? "", date: day(order.createdAt), customer: customer?.name ?? "Anonim", serviceOnly: all === items.length,
//     items: items.map(i => { const cost = i.materials.reduce((total, material) => total + Number(material.usedQty) * Number(material.unitCost), 0), done = ["COMPLETED", "DELIVERED"].includes(i.serviceStatus ?? "");
//       return { id: i.id, name: i.description ?? "", qty: Number(i.quantity), unitPrice: Number(i.unitPrice), total: Number(i.total), status: i.serviceStatus ?? "PENDING", materialCost: cost, profit: done ? Number(i.total) - cost : null,
//         materials: i.materials.map(material => ({ productId: material.productId, name: prods.get(material.productId) ?? "", planned: Number(material.plannedQty), used: Number(material.usedQty) })) }; }),
//     payments: payments.map(payment => ({ id: payment.id, amount: Number(payment.amount), date: day(payment.date), account: financialAccounts.find(financialAccount => financialAccount.id === payment.financialAccountId)?.name ?? "" })),
//     accounts: financialAccounts.filter(financialAccount => financialAccount.currency === order.currency && financialAccount.active && (!financialAccount.branchId || !order.branchId || financialAccount.branchId === order.branchId)).map(financialAccount => ({ id: financialAccount.id, name: financialAccount.name })),
//     flags: { canUpdate: context.perms.has("pos_service:update"), canCreate: context.perms.has("pos_service:create"), canCancel: context.perms.has("pos_service:cancel"), canRefund: context.perms.has("sales:refund") } };
// }

// /** Jwenn yon liy sèvis epi verifye kòmand li fè pati antrepriz la. */
// async function findServiceItem(context: RequestContext, itemId: string) { const i = await db.orderItem.findFirstOrThrow({ where: { id: itemId, kind: "SERVICE" } }); await findServiceOrder(context, i.orderId); return i; }
// /** Make yon sèvis kòm kòmanse (an kou). */
// export async function startService(itemId: string) {
//   return safe(async () => { const context = await getRequestContext("pos_service:update"); const i = await findServiceItem(context, itemId);
//     await db.$transaction(async tx => { await advanceService(tx, { orderItemId: itemId, businessId: context.businessId, to: "IN_PROGRESS" }); await audit(tx, context, "SERVICE_START", "OrderItem", itemId); }); refresh(i.orderId); });
// }
// /** Make yon sèvis kòm livre. */
// export async function deliverService(itemId: string) {
//   return safe(async () => { const context = await getRequestContext("pos_service:update"); const i = await findServiceItem(context, itemId);
//     await db.$transaction(async tx => { await advanceService(tx, { orderItemId: itemId, businessId: context.businessId, to: "DELIVERED" }); await audit(tx, context, "SERVICE_DELIVER", "OrderItem", itemId); }); refresh(i.orderId); });
// }
// /** Fini yon sèvis: konsome materyèl ki itilize vre epi anrejistre pri revyen (COGS). */
// export async function completeServiceAction(itemId: string, used: { productId: string; qty: number }[]) {
//   return safe(async () => { const context = await getRequestContext("pos_service:update"); const i = await findServiceItem(context, itemId);
//     const usedMaterials = z.array(z.object({ productId: z.string(), qty: z.number().min(0) })).parse(used);
//     await db.$transaction(async tx => { await completeService(tx, { orderItemId: itemId, businessId: context.businessId, userId: context.userId, used: usedMaterials }); await audit(tx, context, "SERVICE_COMPLETE", "OrderItem", itemId, { used: usedMaterials }); await notify(tx, { businessId: context.businessId, type: "SERVICE_COMPLETED", message: `Service completed (${i.description ?? i.id})` }); }, { timeout: 30000 }); refresh(i.orderId); });
// }
// /** Anile yon kòmand sèvis (libere rezèvasyon, antre envès); ka bezwen apwobasyon. */
// export async function cancelServiceOrderAction(orderId: string, reason: string) {
//   return safe(async () => { const context = await getRequestContext("pos_service:cancel"); const order = await findServiceOrder(context, orderId);
//     const policy = await getPolicy(db, context.businessId);
//     if (needsApproval("ORDER_CANCEL", policy, Number(order.total), context.perms.has(APPROVAL_TYPES.ORDER_CANCEL.perm))) {
//       const payload = { orderId, reason: reason || "n/a" }; await dryRun(db, tx => cancelServiceOrder(tx, { ...payload, businessId: context.businessId, userId: context.userId }));
//       const approvalRequest = await db.$transaction(tx => requestApproval(tx, { businessId: context.businessId, branchId: order.branchId, type: "ORDER_CANCEL", entityId: orderId, payload, requestedBy: context.userId, reason, summary: `Cancel service order ${order.number} (${Number(order.total).toFixed(2)} ${order.currency})`, amount: Number(order.total), currency: order.currency }));
//       refresh(orderId); return { pending: true as const, approvalId: approvalRequest.id };
//     }
//     await db.$transaction(async tx => { await cancelServiceOrder(tx, { orderId, businessId: context.businessId, userId: context.userId, reason: reason || "n/a" }); await audit(tx, context, "SERVICE_ORDER_CANCEL", "Order", orderId, undefined, reason); }); refresh(orderId); });
// }
// /** Anrejistre yon peman sou yon kòmand sèvis (pasyèl oswa total). */
// export async function payServiceOrder(input: unknown) {
//   return safe(async () => { const context = await getRequestContext("pos_service:create");
//     const data = z.object({ orderId: z.string(), amount: z.coerce.number().positive(), financialAccountId: z.string(), reference: z.string().optional() }).parse(input); await findServiceOrder(context, data.orderId);
//     await db.$transaction(async tx => { await addPayment(tx, { orderId: data.orderId, amount: data.amount, financialAccountId: data.financialAccountId, userId: context.userId, reference: data.reference }); await audit(tx, context, "SERVICE_PAYMENT", "Order", data.orderId, data); }); refresh(data.orderId); });
// }

// /** Ranbouse/anile yon liy sèvis; ka bezwen apwobasyon. */
// export async function refundServiceLine(input: unknown) {
//   return safe(async () => { const context = await getRequestContext("sales:refund");
//     const data = z.object({ itemId: z.string(), refundAmount: z.coerce.number().min(0).default(0), financialAccountId: z.string().optional(), reason: z.string().optional() }).parse(input);
//     const i = await findServiceItem(context, data.itemId);
//     const policy = await getPolicy(db, context.businessId);
//     if (needsApproval("SERVICE_REFUND", policy, data.refundAmount, context.perms.has(APPROVAL_TYPES.SERVICE_REFUND.perm))) {
//       const run = (tx: Parameters<typeof refundServiceItem>[0]) => refundServiceItem(tx, { orderItemId: data.itemId, businessId: context.businessId, userId: context.userId, refundAmount: data.refundAmount, financialAccountId: data.financialAccountId, reason: data.reason });
//       const simulation = await dryRun(db, run), order = await db.order.findUniqueOrThrow({ where: { id: i.orderId } });
//       const approvalRequest = await db.$transaction(tx => requestApproval(tx, { businessId: context.businessId, branchId: order.branchId, type: "SERVICE_REFUND", entityId: data.itemId, requestedBy: context.userId, reason: data.reason,
//         payload: { orderItemId: data.itemId, refundAmount: data.refundAmount, financialAccountId: data.financialAccountId, reason: data.reason },
//         summary: `Refund service line "${i.description ?? ""}" on ${order.number}: net ${simulation.net.toFixed(2)}, cash ${data.refundAmount.toFixed(2)} ${order.currency}`, amount: data.refundAmount || simulation.net, currency: order.currency }));
//       refresh(i.orderId); return { pending: true as const, approvalId: approvalRequest.id, net: 0, refunded: 0 };
//     }
//     const resultValue = await db.$transaction(async tx => { const result = await refundServiceItem(tx, { orderItemId: data.itemId, businessId: context.businessId, userId: context.userId, refundAmount: data.refundAmount, financialAccountId: data.financialAccountId, reason: data.reason }); await audit(tx, context, "SERVICE_LINE_REFUND", "OrderItem", data.itemId, result, data.reason); return result; }, { timeout: 30000 });
//     refresh(i.orderId); return resultValue; });
// }
