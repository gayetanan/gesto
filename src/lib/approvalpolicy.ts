// import { z } from "zod";
// /** Pure policy (no DB) — unit tested. Stored in BusinessSetting "approval_policy"; the expense threshold keeps its own key for compatibility. */
// export const ApprovalPolicy = z.object({
//   refunds: z.boolean().default(false),                 // product returns + service line refunds
//   orderCancellation: z.boolean().default(false),       // cancelling a service order
//   stockAdjustments: z.boolean().default(false),
//   stockAdjustThreshold: z.coerce.number().min(0).default(0), // value (primary currency); 0 = every adjustment
//   financialCorrections: z.boolean().default(false),    // manual journal entries + reversals
//   purchaseThreshold: z.coerce.number().min(0).default(0),    // PO total (primary currency) below this is auto-approved; 0 = every PO needs approval
//   expenseThreshold: z.coerce.number().min(0).default(0),     // 0 = expenses never need approval
// });
// export type ApprovalPolicy = z.infer<typeof ApprovalPolicy>;
// export const APPROVAL_TYPES = {
//   EXPENSE: { perm: "expenses:approve", entity: "Expense" },
//   PURCHASE_ORDER: { perm: "purchasing:approve", entity: "PurchaseOrder" },
//   SALES_RETURN: { perm: "sales:approve", entity: "Order" },
//   SERVICE_REFUND: { perm: "sales:approve", entity: "OrderItem" },
//   ORDER_CANCEL: { perm: "sales:approve", entity: "Order" },
//   STOCK_ADJUST: { perm: "inventory:approve", entity: "Product" },
//   STOCK_COUNT: { perm: "inventory:approve", entity: "Warehouse" },
//   JOURNAL_MANUAL: { perm: "accounting:approve", entity: "JournalEntry" },
//   JOURNAL_REVERSE: { perm: "accounting:approve", entity: "JournalEntry" },
//   TAX_REMITTANCE: { perm: "accounting:approve", entity: "JournalEntry" },
// } as const;
// export type ApprovalType = keyof typeof APPROVAL_TYPES;
// /** Does this operation need a second person? Members who hold the type's approve permission never need one (they would approve it themselves). */
// export function needsApproval(type: ApprovalType, policy: ApprovalPolicy, amount: number, canApprove: boolean) {
//   if (canApprove) return false;
//   switch (type) {
//     case "EXPENSE": return policy.expenseThreshold > 0 && amount >= policy.expenseThreshold;
//     case "PURCHASE_ORDER": return policy.purchaseThreshold === 0 || amount >= policy.purchaseThreshold;
//     case "SALES_RETURN": case "SERVICE_REFUND": return policy.refunds;
//     case "ORDER_CANCEL": return policy.orderCancellation;
//     case "STOCK_ADJUST": case "STOCK_COUNT": return policy.stockAdjustments && Math.abs(amount) >= policy.stockAdjustThreshold;
//     case "JOURNAL_MANUAL": case "JOURNAL_REVERSE": case "TAX_REMITTANCE": return policy.financialCorrections;
//   }
// }
// /** Who may decide a request: the approve permission, not the requester, and inside their branch when bound to one. */
// export function canDecide(approval: { type: string; requestedBy: string; branchId: string | null; status: string }, me: { userId: string; perms: Set<string>; branchId: string | null }) {
//   const config = APPROVAL_TYPES[approval.type as ApprovalType]; if (!config || approval.status !== "PENDING") return false;
//   if (approval.requestedBy === me.userId || !me.perms.has(config.perm)) return false;
//   return !me.branchId || !approval.branchId || approval.branchId === me.branchId;
// }
