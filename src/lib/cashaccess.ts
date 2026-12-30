// import type { Tx } from "./ledger";

// /**
//  * Filt Prisma pou lis kont kès/bank: kont pataje yo (san filyal) + kont filyal sa a.
//  * San filyal (null/undefined) → tout kont yo (Admin oswa Comptab ki pa atache ak yon filyal).
//  */
// export const cashAccountScope = (branchId?: string | null) => (branchId ? { OR: [{ branchId: null }, { branchId }] } : {});

// /**
//  * Refize si yon kont kès ki pou yon filyal itilize pou yon operasyon ki fèt nan yon lòt filyal.
//  * Yon kont pataje (branchId null) oswa yon operasyon san filyal pa janm bloke.
//  */
// export function assertCashAccountBranch(account: { name: string; branchId: string | null }, branchId?: string | null) {
//   if (account.branchId && branchId && account.branchId !== branchId) throw new Error(`WRONG_BRANCH_ACCOUNT: "${account.name}" belongs to another branch`);
// }

// /**
//  * Pou aksyon ki pa gen filyal pa yo (transfè, echanj, dèt, taks, byen, kapital, ekriti manyèl):
//  * yon manm ki atache ak yon filyal ka itilize sèlman kès filyal li oswa kont pataje yo.
//  */
// export async function assertMemberCashAccounts(db: Tx, context: { businessId: string; member: { branchId: string | null } }, ids: (string | null | undefined)[]) {
//   const wanted = [...new Set(ids.filter((id): id is string => !!id))];
//   if (!context.member.branchId || !wanted.length) return;
//   const accounts = await db.financialAccount.findMany({ where: { businessId: context.businessId, id: { in: wanted } }, select: { name: true, branchId: true } });
//   for (const account of accounts) assertCashAccountBranch(account, context.member.branchId);
// }
