// "use server";
// import { AppError, errorCode } from "@/lib/app-error";
// import errorHandler from "@/lib/error-handler";
// import { z } from "zod";
// import { revalidatePath } from "next/cache";
// import { db } from "@/lib/db";
// import { getRequestContext } from "@/lib/context";
// import { safe } from "@/lib/safe";
// import { audit } from "@/lib/audit";
// import { getPolicy, decide } from "@/lib/approvals";
// import { ApprovalPolicy, APPROVAL_TYPES, canDecide } from "@/lib/approvalpolicy";

// const LINKS: Record<string, (id: string) => string> = { PurchaseOrder: id => `/dashboard/purchasing/${id}`, Order: id => `/dashboard/sales/invoice/${id}`, Expense: () => "/dashboard/expenses", JournalEntry: () => "/dashboard/accounting", Product: id => `/dashboard/inventory/history?productId=${id}` };
// /** Inbox: requests the member can decide, their own requests, and history. Branch-bound members only see their branch. */
// export async function approvalsData(input?: unknown) {
//   const context = await getRequestContext(), filters = z.object({ view: z.enum(["todo", "mine", "history"]).default("todo"), type: z.string().max(30).optional() }).parse(input ?? {});
//   const me = { userId: context.userId, perms: context.perms, branchId: context.member.branchId }, myTypes = Object.entries(APPROVAL_TYPES).filter(([, value]) => context.perms.has(value.perm)).map(([key]) => key);
//   const scope = { businessId: context.businessId, ...(context.member.branchId ? { OR: [{ branchId: context.member.branchId }, { branchId: null }] } : {}), ...(filters.type ? { type: filters.type } : {}) };
//   const where = filters.view === "mine" ? { businessId: context.businessId, requestedBy: context.userId, ...(filters.type ? { type: filters.type } : {}) }
//     : filters.view === "todo" ? { ...scope, status: "PENDING", type: filters.type ? filters.type : { in: myTypes }, requestedBy: { not: context.userId } }
//     : { ...scope, status: { not: "PENDING" }, ...(myTypes.length || context.perms.has("audit:read") ? {} : { requestedBy: context.userId }) };
//   const rows = await db.approval.findMany({ where, orderBy: { createdAt: "desc" }, take: 200 });
//   const users = new Map((await db.user.findMany({ where: { id: { in: [...new Set(rows.flatMap(approval => [approval.requestedBy, approval.decidedBy ?? ""]))] } }, select: { id: true, name: true } })).map(user => [user.id, user.name]));
//   const policy = context.perms.has("business:update") ? await getPolicy(db, context.businessId) : null;
//   return { view: filters.view, types: Object.keys(APPROVAL_TYPES), policy: policy, primary: context.business.primaryCurrency,
//     rows: rows.map(approval => ({ id: approval.id, type: approval.type, status: approval.status, summary: approval.summary ?? `${approval.entity} ${approval.entityId}`, amount: approval.amount === null ? null : Number(approval.amount), currency: approval.currency ?? "", reason: approval.reason ?? "", note: approval.note ?? "", error: approval.error ?? "",
//       requester: users.get(approval.requestedBy) ?? "", decider: users.get(approval.decidedBy ?? "") ?? "", date: approval.createdAt.toISOString().slice(0, 16).replace("T", " "), decided: approval.decidedAt?.toISOString().slice(0, 16).replace("T", " ") ?? "",
//       link: approval.entityId !== "-" ? LINKS[approval.entity]?.(approval.entityId) ?? "" : "", canDecide: canDecide(approval, me) })) };
// }
// /** Konte konbyen demann apwobasyon an atant itilizatè a gen dwa deside (pou badj nan meni an). */
// export async function pendingApprovalsCount() {
//   const context = await getRequestContext(), myTypes = Object.entries(APPROVAL_TYPES).filter(([, value]) => context.perms.has(value.perm)).map(([key]) => key); if (!myTypes.length) return 0;
//   return db.approval.count({ where: { businessId: context.businessId, status: "PENDING", type: { in: myTypes }, requestedBy: { not: context.userId }, ...(context.member.branchId ? { OR: [{ branchId: context.member.branchId }, { branchId: null }] } : {}) } });
// }
// /** Approve (replays the request as the approver) or reject. If the replay fails (stock sold since, period closed…), nothing changes and the reason is stored on the request. */
// export async function decideApproval(input: unknown) {
//   return safe(async () => {
//     const context = await getRequestContext(), data = z.object({ id: z.string(), approve: z.boolean(), note: z.string().max(300).optional() }).parse(input);
//     try { await db.$transaction(tx => decide(tx, { approvalId: data.id, businessId: context.businessId, userId: context.userId, perms: context.perms, branchId: context.member.branchId, approve: data.approve, note: data.note }), { timeout: 30000 }); }
//     catch (error) {
//       // Sove rezon echèk la sou demann lan (stock vann depi, peryòd fèmen...), men pa erè desizyon an li menm (pèmisyon, pwòp demann, deja trete).
//       const code = errorCode(error) ?? "", decisionError = code === "FORBIDDEN" || code.startsWith("You cannot") || code.startsWith("This request");
//       if (data.approve && !decisionError) {
//         // Erè ki pa AppError (Prisma, bug) pa sove tèl kèl: yon ref sèlman, detay la ale nan log sèvè a.
//         const stored = errorHandler(error).errors.map(item => item.ref ? `${item.message} (ref ${item.ref})` : item.message).join(" · ").slice(0, 300);
//         await db.approval.updateMany({ where: { id: data.id, businessId: context.businessId, status: "PENDING" }, data: { error: stored } });
//       }
//       throw error;
//     }
//     revalidatePath("/dashboard", "layout");
//   });
// }
// /** Requesters may withdraw their own pending request. */
// export async function withdrawApproval(id: string) {
//   return safe(async () => { const context = await getRequestContext(), approval = await db.approval.findFirstOrThrow({ where: { id, businessId: context.businessId, requestedBy: context.userId, status: "PENDING" } });
//     if (approval.type === "EXPENSE" || approval.type === "PURCHASE_ORDER") throw new AppError("Cancel the expense / purchase order itself");
//     await db.$transaction(async tx => { await tx.approval.update({ where: { id }, data: { status: "CANCELLED", decidedBy: context.userId, decidedAt: new Date() } }); await audit(tx, context, "APPROVAL_WITHDRAWN", approval.entity, approval.entityId, { approval: id }); });
//     revalidatePath("/dashboard/approvals"); });
// }
// /** Anrejistre politik apwobasyon antrepriz la (ki operasyon ki bezwen yon dezyèm moun, ak limit montan). */
// export async function saveApprovalPolicy(input: unknown) {
//   return safe(async () => {
//     const context = await getRequestContext("business:update"), policy = ApprovalPolicy.parse(input), { expenseThreshold, ...rest } = policy;
//     await db.$transaction(async tx => {
//       await tx.businessSetting.upsert({ where: { businessId_key: { businessId: context.businessId, key: "approval_policy" } }, update: { value: rest }, create: { businessId: context.businessId, key: "approval_policy", value: rest } });
//       await tx.businessSetting.upsert({ where: { businessId_key: { businessId: context.businessId, key: "expense_approval_threshold" } }, update: { value: expenseThreshold }, create: { businessId: context.businessId, key: "expense_approval_threshold", value: expenseThreshold } });
//       await audit(tx, context, "APPROVAL_POLICY", "BusinessSetting", context.businessId, policy);
//     }); revalidatePath("/dashboard/approvals");
//   });
// }
