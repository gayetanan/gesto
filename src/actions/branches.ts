// "use server";
// import { AppError } from "@/lib/app-error";
// import { z } from "zod";
// import { revalidatePath } from "next/cache";
// import { db } from "@/lib/db";
// import { getRequestContext } from "@/lib/context";
// import { safe } from "@/lib/safe";
// import { audit } from "@/lib/audit";
// import { branchReport } from "@/lib/branchreport";

// /** Done debaz paj filyal yo: deviz prensipal, si itilizatè a bloke sou yon filyal, si li ka kreye filyal. */
// export async function branchesMeta() {
//   const context = await getRequestContext("reports:read");
//   return { primary: context.business.primaryCurrency, locked: !!context.member.branchId, canCreate: context.perms.has("branches:create") };
// }
// /** Kalkile rapò pa filyal (lavant, depans, rezilta) pou yon peryòd. */
// export async function runBranchReport(input: unknown) {
//   return safe(async () => {
//     const context = await getRequestContext("reports:read"); const data = z.object({ from: z.string().optional(), to: z.string().optional() }).parse(input);
//     return branchReport(db, { businessId: context.businessId, branchId: context.member.branchId ?? undefined, from: data.from ? new Date(data.from + "T00:00:00Z") : undefined, to: data.to ? new Date(data.to + "T23:59:59.999Z") : undefined });
//   });
// }
// /** Kreye yon nouvo filyal (non, adrès, telefòn). */
// export async function createBranch(input: unknown) {
//   return safe(async () => {
//     const context = await getRequestContext("branches:create"); const data = z.object({ name: z.string().min(2), address: z.string().optional(), phone: z.string().optional() }).parse(input);
//     if (await db.branch.findUnique({ where: { businessId_name: { businessId: context.businessId, name: data.name } } })) throw new AppError("Branch name already exists");
//     await db.$transaction(async tx => { const branch = await tx.branch.create({ data: { businessId: context.businessId, ...data } }); await tx.warehouse.create({ data: { businessId: context.businessId, branchId: branch.id, name: `${data.name} Warehouse`, isDefault: true } }); await audit(tx, context, "BRANCH_CREATE", "Branch", branch.id, data); });
//     revalidatePath("/dashboard/branches");
//   });
// }
