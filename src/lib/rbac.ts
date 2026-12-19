import { AppError } from "@/lib/app-error";
import { db } from "./db";
import { auth } from "./auth";

export const MODULES = ["business", "users", "roles", "accounting", "expenses", "debts", "transfers", "assets", "reports", "inventory", "purchasing", "services", "sales", "pos_product", "pos_service", "branches", "audit", "approvals", "payroll"] as const;
export const ACTIONS = ["create", "read", "update", "delete", "approve", "cancel", "export", "print", "refund"] as const;
export const ALL_PERMISSIONS = MODULES.flatMap(module => ACTIONS.map(action => `${module}:${action}`));
const all = (modules: string[], actions: readonly string[] = ACTIONS) => modules.flatMap(moduleName => actions.map(action => `${moduleName}:${action}`));

const READ = ["read"], READ_CREATE = ["read", "create"], READ_CREATE_UPDATE = ["read", "create", "update"];

export const DEFAULT_ROLES: Record<string, string[]> = {
  Admin: ALL_PERMISSIONS,
  Accounting: [...all(["accounting", "expenses", "debts", "transfers", "assets", "reports", "payroll"]), ...all(["services"], READ_CREATE_UPDATE), ...all(["branches"], READ)],
  "Purchasing Manager": [...all(["purchasing"]), ...all(["inventory"], READ_CREATE_UPDATE), ...all(["reports"], READ)],
  "Product Cashier": [...all(["pos_product", "sales"], [...READ_CREATE, "print"]), ...all(["inventory"], READ)],
  "Service Cashier": [...all(["pos_service", "sales"], [...READ_CREATE, "update", "print"]), ...all(["services", "inventory"], READ)],
  "Branch Manager": [...all(["reports", "inventory", "sales", "services", "branches"], READ)],
};

/** Verifye itilizatè a konekte epi manm antrepriz la; retounen pèmisyon li. */
export async function requireMember(businessId: string) {
  const session = await auth();
  const userId = (session?.user as any)?.id as string | undefined;
  if (!userId) throw new AppError("UNAUTHENTICATED");

  const businessMember = await db.businessMember.findUnique({
    where: { businessId_userId: { businessId, userId } },
    include: { role: { include: { permissions: { include: { permission: true } } } } },
  });
  if (!businessMember || !businessMember.active) throw new AppError("FORBIDDEN"); // multi-tenant isolation
  return { userId, member: businessMember, perms: new Set(businessMember.role.permissions.map(permission => permission.permission.code)) };
}
/** Verifye itilizatè a gen yon pèmisyon presi nan antrepriz la. */
export async function requirePermission(businessId: string, perm: string) {
  const context = await requireMember(businessId);
  if (!context.perms.has(perm)) throw new AppError("FORBIDDEN: " + perm);
  return context;
}
/** Branch isolation: members bound to a branch can only touch that branch. */
export function assertBranch(context: { member: { branchId: string | null } }, branchId: string) {
  if (context.member.branchId && context.member.branchId !== branchId) throw new AppError("FORBIDDEN_BRANCH");
}
