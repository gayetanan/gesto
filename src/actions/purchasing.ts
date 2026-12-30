// "use server";
// import { z } from "zod";
// import { revalidatePath } from "next/cache";
// import { db } from "@/lib/db";
// import { getRequestContext } from "@/lib/context";
// import { safe } from "@/lib/safe";
// import { audit } from "@/lib/audit";
// import { createPO, addExpense, payPurchaseOrder, createReceipt, validateReceipt } from "@/lib/purchasing";
// import { returnToSupplier as doReturn } from "@/lib/purchasereturn";
// import { latestRate } from "@/lib/accounting";
// import { getPolicy, dryRun, requestApproval } from "@/lib/approvals";
// import { needsApproval, APPROVAL_TYPES } from "@/lib/approvalpolicy";


// type RequestContext = Awaited<ReturnType<typeof getRequestContext>>;
// const day = (date: Date | null) => (date ? date.toISOString().slice(0, 10) : null);
// const scope = (context: RequestContext) => ({ businessId: context.businessId, ...(context.member.branchId ? { branchId: context.member.branchId } : {}) }); // branch isolation
// /** Jwenn yon PO nan antrepriz/filyal itilizatè a oswa voye erè. */
// async function findPurchaseOrder(context: RequestContext, id: string) {
//   const purchaseOrder = await db.purchaseOrder.findFirst({ where: { id, ...scope(context) } });
//   if (!purchaseOrder) throw new Error("Purchase order not found");
//   return purchaseOrder;
// }
// const refresh = (id?: string) => { revalidatePath("/dashboard/purchasing"); if (id) revalidatePath(`/dashboard/purchasing/${id}`); revalidatePath("/dashboard/inventory"); };

// /** Lis bon kòmand acha (PO) yo. */
// export async function listPurchaseOrders() {
//   const context = await getRequestContext("purchasing:read");
//   const rows = await db.purchaseOrder.findMany({ where: scope(context), include: { supplier: true }, orderBy: { createdAt: "desc" }, take: 300 });
//   return { canCreate: context.perms.has("purchasing:create"),
//     open: rows.filter(purchaseOrder => !["RECEIVED", "CANCELLED"].includes(purchaseOrder.status)).length,
//     rows: rows.map(purchaseOrder => ({ id: purchaseOrder.id, number: purchaseOrder.number, supplier: purchaseOrder.supplier.name, status: purchaseOrder.status, currency: purchaseOrder.currency, total: Number(purchaseOrder.total), paid: Number(purchaseOrder.paid), received: Number(purchaseOrder.receivedValue), date: day(purchaseOrder.createdAt)! })) };
// }

// /** Done fòm kreyasyon PO: founisè, pwodui, depo, deviz. */
// export async function poFormData() {
//   const context = await getRequestContext("purchasing:create");
//   const [suppliers, products, warehouses, currencies] = await Promise.all([
//     db.supplier.findMany({ where: { businessId: context.businessId }, orderBy: { name: "asc" } }),
//     db.product.findMany({ where: { businessId: context.businessId, active: true, children: { none: {} } }, orderBy: { name: "asc" } }),
//     db.warehouse.findMany({ where: { businessId: context.businessId, active: true, ...(context.member.branchId ? { branchId: context.member.branchId } : {}) }, include: { branch: true } }),
//     db.currency.findMany({ where: { businessId: context.businessId } })]);
//   return { primary: context.business.primaryCurrency, suppliers: suppliers.map(supplier => ({ id: supplier.id, name: supplier.name })), currencies: currencies.map(currency => currency.code),
//     products: products.map(product => ({ id: product.id, name: product.name, sku: product.sku, cost: Number(product.purchasePrice) })), warehouses: warehouses.map(warehouse => ({ id: warehouse.id, name: `${warehouse.branch.name} – ${warehouse.name}` })) };
// }

// /** Kreye yon founisè rapid depi fòm PO a. */
// export async function createSupplier(input: unknown) {
//   return safe(async () => {
//     const context = await getRequestContext("purchasing:create");
//     const data = z.object({ name: z.string().min(2), phone: z.string().optional(), email: z.string().optional() }).parse(input);
//     const supplier = await db.supplier.create({ data: { businessId: context.businessId, ...data } });
//     return { id: supplier.id, name: supplier.name };
//   });
// }

// const purchaseOrderItem = z.object({ supplierId: z.string(), warehouseId: z.string(), currency: z.string().length(3), paymentType: z.enum(["CASH", "CREDIT"]), dueDate: z.string().optional(), notes: z.string().optional(),
//   items: z.array(z.object({ productId: z.string(), quantity: z.coerce.number().positive(), unitCost: z.coerce.number().min(0) })).min(1) });
// /** Kreye yon bon kòmand acha (PO) ak liy li yo. */
// export async function createPurchaseOrder(input: unknown) {
//   return safe(async () => {
//     const context = await getRequestContext("purchasing:create"); const data = purchaseOrderItem.parse(input);
//     if (context.member.branchId && !(await db.warehouse.findFirst({ where: { id: data.warehouseId, branchId: context.member.branchId } }))) throw new Error("FORBIDDEN_BRANCH");
//     const purchaseOrderValue = await db.$transaction(async tx => {
//       const purchaseOrder = await createPO(tx, { businessId: context.businessId, warehouseId: data.warehouseId, supplierId: data.supplierId, currency: data.currency, paymentType: data.paymentType,
//         dueDate: data.dueDate ? new Date(data.dueDate) : undefined, notes: data.notes || undefined, userId: context.userId, items: data.items });
//       await audit(tx, context, "PO_CREATE", "PurchaseOrder", purchaseOrder.id, { number: purchaseOrder.number, total: purchaseOrder.total.toString() }); return purchaseOrder;
//     });
//     refresh(); return { id: purchaseOrderValue.id };
//   });
// }

// /** Chaje tout detay yon PO: liy, resepsyon, peman, depans adisyonèl. */
// export async function getPurchaseOrder(id: string) {
//   const context = await getRequestContext("purchasing:read"); const purchaseOrder = await findPurchaseOrder(context, id);
//   const [supplier, items, receipts, payments, expenses, financialAccounts] = await Promise.all([
//     db.supplier.findUniqueOrThrow({ where: { id: purchaseOrder.supplierId } }),
//     db.purchaseOrderItem.findMany({ where: { orderId: id } }),
//     db.goodsReceipt.findMany({ where: { orderId: id }, include: { items: true }, orderBy: { createdAt: "desc" } }),
//     db.purchasePayment.findMany({ where: { orderId: id }, orderBy: { date: "desc" } }),
//     db.purchaseExpense.findMany({ where: { orderId: id }, orderBy: { date: "desc" } }),
//     db.financialAccount.findMany({ where: { businessId: context.businessId } })]);
//   const prods = new Map((await db.product.findMany({ where: { id: { in: items.map(i => i.productId) } } })).map(product => [product.id, product]));
//   const productName = (productId: string) => prods.get(productId)?.name ?? productId, financialAccountNameById = new Map(financialAccounts.map(financialAccount => [financialAccount.id, financialAccount.name]));
//   return { id: purchaseOrder.id, number: purchaseOrder.number, status: purchaseOrder.status, currency: purchaseOrder.currency, paymentType: purchaseOrder.paymentType, dueDate: day(purchaseOrder.dueDate), notes: purchaseOrder.notes ?? "", supplier: supplier.name,
//     total: Number(purchaseOrder.total), extra: Number(purchaseOrder.extraExpenses), extraAllocated: Number(purchaseOrder.extraAllocated), paid: Number(purchaseOrder.paid), receivedValue: Number(purchaseOrder.receivedValue),
//     items: items.map(i => ({ id: i.id, name: productName(i.productId), sku: prods.get(i.productId)?.sku ?? "", qty: Number(i.quantity), received: Number(i.received), returned: Number(i.returned), unitCost: Number(i.unitCost) })),
//     receipts: receipts.map(receipt => ({ id: receipt.id, number: receipt.number, status: receipt.status, date: day(receipt.createdAt)!, lines: receipt.items.map(i => ({ name: productName(i.productId), qty: Number(i.quantity), extra: Number(i.allocatedExtra) })) })),
//     payments: payments.map(payment => ({ id: payment.id, amount: Number(payment.amount), date: day(payment.date)!, reference: payment.reference ?? "", account: financialAccountNameById.get(payment.financialAccountId) ?? "" })),
//     expenses: expenses.map(expense => ({ id: expense.id, description: expense.description, amount: Number(expense.amount), date: day(expense.date)!, account: financialAccountNameById.get(expense.financialAccountId) ?? "" })),
//     accounts: financialAccounts.filter(financialAccount => financialAccount.currency === purchaseOrder.currency && financialAccount.active && (!financialAccount.branchId || financialAccount.branchId === purchaseOrder.branchId)).map(financialAccount => ({ id: financialAccount.id, name: financialAccount.name })),
//     flags: { canCreate: context.perms.has("purchasing:create"), canUpdate: context.perms.has("purchasing:update"), canApprove: context.perms.has("purchasing:approve"), canCancel: context.perms.has("purchasing:cancel") } };
// }

// /** Chanje estati yon PO si estati aktyèl la pèmèt sa (workflow). */
// async function move(id: string, perm: string, from: string[], to: string) {
//   return safe(async () => {
//     const context = await getRequestContext(perm); const purchaseOrder = await findPurchaseOrder(context, id);
//     if (!from.includes(purchaseOrder.status)) throw new Error(`Invalid status: ${purchaseOrder.status}`);
//     await db.$transaction(async tx => {
//       await tx.purchaseOrder.update({ where: { id }, data: { status: to, ...(to === "APPROVED" ? { approvedBy: context.userId } : {}) } });
//       if (to === "APPROVED") {
//         const pend = await tx.approval.findFirst({ where: { businessId: context.businessId, type: "PURCHASE_ORDER", entityId: id, status: "PENDING" } });
//         if (pend?.requestedBy === context.userId) throw new Error("You cannot approve your own request");
//         if (pend) await tx.approval.update({ where: { id: pend.id }, data: { status: "APPROVED", decidedBy: context.userId, decidedAt: new Date() } });
//         else await tx.approval.create({ data: { businessId: context.businessId, branchId: purchaseOrder.branchId || null, type: "PURCHASE_ORDER", entity: "PurchaseOrder", entityId: id, requestedBy: purchaseOrder.createdBy, decidedBy: context.userId, decidedAt: new Date(), status: "APPROVED", summary: purchaseOrder.number, amount: purchaseOrder.total, currency: purchaseOrder.currency } });
//       }
//       await audit(tx, context, `PO_${to}`, "PurchaseOrder", id, { from: purchaseOrder.status });
//     });
//     refresh(id);
//   });
// }
// /** Submit: POs under the policy's purchase threshold (or submitted by an approver) are approved at once; others wait in the approvals inbox. */
// export async function submitPO(id: string) {
//   return safe(async () => {
//     const context = await getRequestContext("purchasing:update"), purchaseOrder = await findPurchaseOrder(context, id); if (purchaseOrder.status !== "DRAFT") throw new Error(`Invalid status: ${purchaseOrder.status}`);
//     const policy = await getPolicy(db, context.businessId); let amount = Number(purchaseOrder.total);
//     if (purchaseOrder.currency !== context.business.primaryCurrency) { try { amount = Number(purchaseOrder.total) * Number(await latestRate(db, context.businessId, purchaseOrder.currency, context.business.primaryCurrency)); } catch { amount = Number.MAX_SAFE_INTEGER; } }
//     const needs = needsApproval("PURCHASE_ORDER", policy, amount, context.perms.has(APPROVAL_TYPES.PURCHASE_ORDER.perm)), supplier = await db.supplier.findUnique({ where: { id: purchaseOrder.supplierId } });
//     await db.$transaction(async tx => {
//       await tx.purchaseOrder.update({ where: { id }, data: needs ? { status: "PENDING_APPROVAL" } : { status: "APPROVED", approvedBy: context.userId } });
//       if (needs) await requestApproval(tx, { businessId: context.businessId, branchId: purchaseOrder.branchId || null, type: "PURCHASE_ORDER", entityId: id, payload: null, requestedBy: context.userId, summary: `${purchaseOrder.number} · ${supplier?.name ?? ""} · ${Number(purchaseOrder.total).toFixed(2)} ${purchaseOrder.currency}`, amount: Number(purchaseOrder.total), currency: purchaseOrder.currency });
//       await audit(tx, context, needs ? "PO_PENDING_APPROVAL" : "PO_APPROVED", "PurchaseOrder", id, { from: "DRAFT", auto: !needs });
//     });
//     refresh(id); revalidatePath("/dashboard/approvals"); return { pending: needs };
//   });
// }
// /** Apwouve yon PO ki an atant apwobasyon. */
// export async function approvePO(id: string) { return move(id, "purchasing:approve", ["PENDING_APPROVAL"], "APPROVED"); }
// /** Make yon PO apwouve kòm kòmande bay founisè a. */
// export async function orderPO(id: string) { return move(id, "purchasing:update", ["APPROVED"], "ORDERED"); }
// /** Anile yon PO (rezon obligatwa). */
// export async function cancelPO(id: string, reason: string) {
//   return safe(async () => {
//     const context = await getRequestContext("purchasing:cancel"); const purchaseOrder = await findPurchaseOrder(context, id);
//     if (!["DRAFT", "PENDING_APPROVAL", "APPROVED", "ORDERED"].includes(purchaseOrder.status)) throw new Error("Cannot cancel in status " + purchaseOrder.status);
//     if (purchaseOrder.receivedValue.gt(0) || purchaseOrder.paid.gt(0) || purchaseOrder.extraExpenses.gt(0)) throw new Error("Order has receipts, payments or expenses – use corrective entries");
//     await db.$transaction(async tx => { await tx.purchaseOrder.update({ where: { id }, data: { status: "CANCELLED" } }); await tx.approval.updateMany({ where: { businessId: context.businessId, type: "PURCHASE_ORDER", entityId: id, status: "PENDING" }, data: { status: "CANCELLED", decidedBy: context.userId, decidedAt: new Date() } }); await audit(tx, context, "PO_CANCELLED", "PurchaseOrder", id, undefined, reason || "n/a"); });
//     refresh(id);
//   });
// }

// /** Ajoute yon depans sou yon PO (transpò, dwàn…) ki ogmante pri revyen (landed cost). */
// export async function addPurchaseExpense(input: unknown) {
//   return safe(async () => {
//     const context = await getRequestContext("purchasing:create");
//     const data = z.object({ orderId: z.string(), description: z.string().min(2), amount: z.coerce.number().positive(), financialAccountId: z.string() }).parse(input);
//     await findPurchaseOrder(context, data.orderId);
//     await db.$transaction(async tx => { await addExpense(tx, { ...data, businessId: context.businessId, userId: context.userId }); await audit(tx, context, "PO_EXPENSE", "PurchaseOrder", data.orderId, data); }, { timeout: 20000 });
//     refresh(data.orderId);
//   });
// }
// /** Peye founisè a pou yon PO (pasyèl oswa total). */
// export async function payPurchase(input: unknown) {
//   return safe(async () => {
//     const context = await getRequestContext("purchasing:create");
//     const data = z.object({ orderId: z.string(), amount: z.coerce.number().positive(), financialAccountId: z.string(), reference: z.string().optional() }).parse(input);
//     await findPurchaseOrder(context, data.orderId);
//     await db.$transaction(async tx => { await payPurchaseOrder(tx, { ...data, businessId: context.businessId, userId: context.userId }); await audit(tx, context, "PO_PAYMENT", "PurchaseOrder", data.orderId, data); }, { timeout: 20000 });
//     refresh(data.orderId);
//   });
// }
// /** Anrejistre resepsyon machandiz pou yon PO (bouyon, pasyèl posib). */
// export async function receiveGoods(input: unknown) {
//   return safe(async () => {
//     const context = await getRequestContext("purchasing:create");
//     const data = z.object({ orderId: z.string(), notes: z.string().optional(), validate: z.boolean().default(true), items: z.array(z.object({ orderItemId: z.string(), qty: z.coerce.number().positive() })).min(1) }).parse(input);
//     await findPurchaseOrder(context, data.orderId);
//     const receiptValue = await db.$transaction(async tx => {
//       const receipt = await createReceipt(tx, { orderId: data.orderId, businessId: context.businessId, userId: context.userId, notes: data.notes, items: data.items });
//       if (data.validate) await validateReceipt(tx, { receiptId: receipt.id, businessId: context.businessId, userId: context.userId });
//       await audit(tx, context, data.validate ? "GR_VALIDATED" : "GR_DRAFT", "GoodsReceipt", receipt.id, { number: receipt.number }); return receipt;
//     }, { timeout: 30000 });
//     refresh(data.orderId); return { number: receiptValue.number };
//   });
// }
// /** Valide yon resepsyon: stock antre, pri mwayen ajou, antre kontab. */
// export async function validateGoodsReceipt(receiptId: string) {
//   return safe(async () => {
//     const context = await getRequestContext("purchasing:create");
//     const goodsReceipt = await db.goodsReceipt.findFirstOrThrow({ where: { id: receiptId, businessId: context.businessId } }); await findPurchaseOrder(context, goodsReceipt.orderId);
//     await db.$transaction(async tx => { await validateReceipt(tx, { receiptId, businessId: context.businessId, userId: context.userId }); await audit(tx, context, "GR_VALIDATED", "GoodsReceipt", receiptId); }, { timeout: 30000 });
//     refresh(goodsReceipt.orderId);
//   });
// }

// /** Lis retou machandiz bay founisè pou yon PO. */
// export async function purchaseReturnsOf(id: string) {
//   const context = await getRequestContext("purchasing:read"); await findPurchaseOrder(context, id);
//   const rows = await db.purchaseReturn.findMany({ where: { orderId: id }, include: { items: true }, orderBy: { createdAt: "desc" } });
//   const prods = new Map((await db.product.findMany({ where: { businessId: context.businessId } })).map(product => [product.id, product.name]));
//   return rows.map(receipt => ({ id: receipt.id, number: receipt.number, date: day(receipt.createdAt)!, value: Number(receipt.value), lines: receipt.items.map(i => `${prods.get(i.productId) ?? ""} ×${Number(i.quantity)}`).join(", ") }));
// }
// /** Retounen machandiz bay founisè a: stock soti, kredi/ranbousman founisè anrejistre. */
// export async function returnToSupplier(input: unknown) {
//   return safe(async () => {
//     const context = await getRequestContext("purchasing:refund");
//     const data = z.object({ orderId: z.string(), notes: z.string().optional(), refundAmount: z.coerce.number().min(0).default(0), financialAccountId: z.string().optional(), items: z.array(z.object({ orderItemId: z.string(), qty: z.coerce.number().positive() })).min(1) }).parse(input);
//     await findPurchaseOrder(context, data.orderId);
//     const purchaseReturnValue = await db.$transaction(async tx => { const purchaseReturn = await doReturn(tx, { ...data, businessId: context.businessId, userId: context.userId }); await audit(tx, context, "PO_RETURN", "PurchaseOrder", data.orderId, purchaseReturn); return purchaseReturn; }, { timeout: 30000 });
//     refresh(data.orderId); return purchaseReturnValue;
//   });
// }
