// import { AppError } from "@/lib/app-error";
// import { Prisma } from "../generated/prisma/client";
// import type { Tx } from "./ledger";
// import { notify } from "./notify";
// import { audit } from "./audit";
// import { ApprovalPolicy, APPROVAL_TYPES, canDecide, type ApprovalType } from "./approvalpolicy";
// import { processReturn } from "./refunds";
// import { refundServiceItem, cancelServiceOrder } from "./services";
// import { adjustStockPosted } from "./inventoryops";
// import { applyStockCount } from "./stockcount";
// import { remitTaxEntry } from "./taxremit";
// import { manualEntry, reverseChecked } from "./accountingadmin";
// import { decideExpense } from "./finance";

// /** Li politik apwobasyon antrepriz la (ak valè pa defo). */
// export async function getPolicy(tx: Tx, businessId: string): Promise<ApprovalPolicy> {
//   const [payload, threshold] = await Promise.all([tx.businessSetting.findUnique({ where: { businessId_key: { businessId, key: "approval_policy" } } }), tx.businessSetting.findUnique({ where: { businessId_key: { businessId, key: "expense_approval_threshold" } } })]);
//   return ApprovalPolicy.parse({ ...((payload?.value as object) ?? {}), expenseThreshold: Number(threshold?.value ?? 0) });
// }
// const DRY_RUN = Symbol("dry-run");
// /** Runs fn inside a transaction that is always rolled back: proves a request is valid today (stock, balances, statuses) without changing anything. */
// export async function dryRun<T>(db: { $transaction: <R>(operation: (tx: Tx) => Promise<R>, options?: object) => Promise<R> }, operation: (tx: Tx) => Promise<T>): Promise<T> {
//   let out: T | undefined;
//   try { await db.$transaction(async tx => { out = await operation(tx); throw DRY_RUN; }, { timeout: 30000 }); } catch (error) { if (error !== DRY_RUN) throw error; }
//   return out as T;
// }
// /** Kreye yon demann apwobasyon ak done operasyon an pou egzekite l pita. */
// export async function requestApproval(tx: Tx, input: { businessId: string; branchId?: string | null; type: ApprovalType; entityId: string; payload: unknown; summary: string; amount?: number; currency?: string; requestedBy: string; reason?: string }) {
//   const config = APPROVAL_TYPES[input.type];
//   if (input.entityId !== "-" && await tx.approval.findFirst({ where: { businessId: input.businessId, type: input.type, entityId: input.entityId, status: "PENDING" } })) throw new AppError("A request for this item is already waiting for approval");
//   const approval = await tx.approval.create({ data: { businessId: input.businessId, branchId: input.branchId ?? null, type: input.type, entity: config.entity, entityId: input.entityId, requestedBy: input.requestedBy, summary: input.summary.slice(0, 300),
//     amount: input.amount !== undefined ? new Prisma.Decimal(Math.round(input.amount * 100) / 100) : null, currency: input.currency ?? null, payload: (input.payload ?? null) as Prisma.InputJsonValue, reason: input.reason?.slice(0, 300) ?? null } });
//   await notify(tx, { businessId: input.businessId, type: "PENDING_APPROVAL", message: `Approval needed: ${input.summary}`.slice(0, 300) });
//   return approval;
// }
// type Actor = { businessId: string; userId: string };
// /** Replays the stored, already-validated request as the approver. Throws if it is no longer possible (e.g. stock was sold since). */
// const EXECUTORS: Record<ApprovalType, (tx: Tx, payload: any, actor: Actor, request: { entityId: string }) => Promise<unknown>> = {
//   EXPENSE: (tx, _p, actor, request) => decideExpense(tx, { expenseId: request.entityId, businessId: actor.businessId, userId: actor.userId, approve: true }),
//   PURCHASE_ORDER: async (tx, _p, actor, request) => { const purchaseOrder = await tx.purchaseOrder.findFirstOrThrow({ where: { id: request.entityId, businessId: actor.businessId } }); if (purchaseOrder.status !== "PENDING_APPROVAL") throw new AppError("Purchase order is " + purchaseOrder.status);
//     await tx.purchaseOrder.update({ where: { id: purchaseOrder.id }, data: { status: "APPROVED", approvedBy: actor.userId } }); },
//   SALES_RETURN: (tx, payload, actor) => processReturn(tx, { ...payload, businessId: actor.businessId, userId: actor.userId }),
//   SERVICE_REFUND: (tx, payload, actor) => refundServiceItem(tx, { ...payload, businessId: actor.businessId, userId: actor.userId }),
//   ORDER_CANCEL: (tx, payload, actor) => cancelServiceOrder(tx, { ...payload, businessId: actor.businessId, userId: actor.userId }),
//   STOCK_ADJUST: (tx, payload, actor) => adjustStockPosted(tx, { ...payload, businessId: actor.businessId, userId: actor.userId }),
//   STOCK_COUNT: (tx, payload, actor) => applyStockCount(tx, { ...payload, businessId: actor.businessId, userId: actor.userId }),
//   JOURNAL_MANUAL: (tx, payload, actor) => manualEntry(tx, { ...payload, date: new Date(payload.date), businessId: actor.businessId, userId: actor.userId }),
//   JOURNAL_REVERSE: (tx, payload, actor) => reverseChecked(tx, { ...payload, businessId: actor.businessId, userId: actor.userId }),
//   TAX_REMITTANCE: (tx, payload, actor) => remitTaxEntry(tx, { ...payload, businessId: actor.businessId, userId: actor.userId }),
// };
// const ON_REJECT: Partial<Record<ApprovalType, (tx: Tx, actor: Actor, request: { entityId: string }) => Promise<unknown>>> = {
//   EXPENSE: (tx, actor, request) => decideExpense(tx, { expenseId: request.entityId, businessId: actor.businessId, userId: actor.userId, approve: false }),
//   PURCHASE_ORDER: (tx, actor, request) => tx.purchaseOrder.updateMany({ where: { id: request.entityId, businessId: actor.businessId, status: "PENDING_APPROVAL" }, data: { status: "DRAFT" } }),
// };
// /** Apwouve oswa rejte yon demann; si apwouve, egzekite operasyon an (EXECUTORS) epi notifye moun ki te mande a. */
// export async function decide(tx: Tx, input: { approvalId: string; businessId: string; userId: string; perms: Set<string>; branchId: string | null; approve: boolean; note?: string }) {
//   const approval = await tx.approval.findFirstOrThrow({ where: { id: input.approvalId, businessId: input.businessId } });
//   if (approval.status !== "PENDING") throw new AppError("This request was already " + approval.status.toLowerCase());
//   if (approval.requestedBy === input.userId) throw new AppError("You cannot decide your own request");
//   if (!canDecide(approval, input)) throw new AppError("FORBIDDEN: " + (APPROVAL_TYPES[approval.type as ApprovalType]?.perm ?? "approve"));
//   const actor = { businessId: input.businessId, userId: input.userId }, type = approval.type as ApprovalType;
//   if (input.approve) await EXECUTORS[type](tx, approval.payload, actor, approval); else await ON_REJECT[type]?.(tx, actor, approval);
//   // decideExpense also closes the row: update by id regardless
//   await tx.approval.update({ where: { id: approval.id }, data: { status: input.approve ? "APPROVED" : "REJECTED", decidedBy: input.userId, decidedAt: new Date(), note: input.note?.slice(0, 300) || null, error: null } });
//   await audit(tx, { businessId: input.businessId, branchId: approval.branchId ?? undefined, userId: input.userId }, input.approve ? "APPROVAL_APPROVED" : "APPROVAL_REJECTED", approval.entity, approval.entityId, { type, approval: approval.id, requestedBy: approval.requestedBy }, input.note);
//   await notify(tx, { businessId: input.businessId, userId: approval.requestedBy, type: input.approve ? "APPROVAL_APPROVED" : "APPROVAL_REJECTED", message: `${input.approve ? "Approved" : "Rejected"}: ${approval.summary ?? type}${input.note ? ` – ${input.note}` : ""}`.slice(0, 300) });
//   return approval;
// }
