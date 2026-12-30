// import { Prisma } from "../generated/prisma/client";
// import { ALL_PERMISSIONS, DEFAULT_ROLES } from "./rbac";
// import { requirePermissionIds } from "./permissions";

// /** Called when a business is created: permissions, roles, branch, warehouse, currency, chart of accounts, period. */
// const currencyName = (code: string) => { try { return new Intl.DisplayNames(["en"], { type: "currency" }).of(code) ?? code; } catch { return code; } };
// /**
//  * Inisyalize yon nouvo antrepriz: wòl, plan kont, deviz, filyal ak depo prensipal.
//  * Tout ekriti yo fèt an lo (createMany) pou tranzaksyon an rete kout menm lè baz done a lwen.
//  * Katalòg pèmisyon an dwe deja seed (`npm run db:permissions`); fonksyon sa a pa kreye pèmisyon.
//  */
// export async function bootstrapBusiness(tx: Prisma.TransactionClient, businessId: string, ownerId: string, primary: string, extra: string[] = []) {
//   const permissionIdByCode = await requirePermissionIds(tx, ALL_PERMISSIONS); // 1 SELECT; erè klè si seed pèmisyon an pa t kouri

//   // Wòl sistèm yo: 1 INSERT pou wòl yo + 1 INSERT pou tout lyen wòl↔pèmisyon.
//   const roleNames = Object.keys(DEFAULT_ROLES);
//   await tx.role.createMany({ data: roleNames.map(name => ({ businessId, name, system: true })) });
//   const roles = await tx.role.findMany({ where: { businessId, name: { in: roleNames } }, select: { id: true, name: true } });
//   await tx.rolePermission.createMany({
//     data: roles.flatMap(role => DEFAULT_ROLES[role.name].map(code => ({ roleId: role.id, permissionId: permissionIdByCode.get(code)! }))),
//     skipDuplicates: true,
//   });
//   const adminRoleId = roles.find(role => role.name === "Admin")!.id;

//   await tx.businessMember.create({ data: { businessId, userId: ownerId, roleId: adminRoleId } });
//   const branch = await tx.branch.create({ data: { businessId, name: "Main", isDefault: true } });
//   await tx.warehouse.create({ data: { businessId, branchId: branch.id, name: "Main Warehouse", isDefault: true } });

//   const currencyCodes = [...new Set([primary, ...extra])];
//   await tx.currency.createMany({ data: currencyCodes.map(code => ({ businessId, code, name: currencyName(code), symbol: code })), skipDuplicates: true });

//   const chartAccount: [string, string, any][] = [["1000", "Cash & Bank", "ASSET"], ["1100", "Accounts Receivable", "ASSET"], ["1200", "Inventory", "ASSET"], ["1500", "Fixed Assets", "ASSET"], ["1590", "Accumulated Depreciation", "ASSET"],
//   ["2000", "Accounts Payable", "LIABILITY"], ["3000", "Owner Capital", "EQUITY"], ["4000", "Sales Revenue", "REVENUE"], ["4100", "Service Revenue", "REVENUE"],
//   ["5000", "Cost of Goods Sold", "EXPENSE"], ["5100", "Operating Expenses", "EXPENSE"], ["5200", "Depreciation Expense", "EXPENSE"], ["5300", "Bank & Transfer Fees", "EXPENSE"]];
//   await tx.chartOfAccount.createMany({ data: chartAccount.map(([code, name, type]) => ({ businessId, code, name, type })) });
//   const cashChartAccount = await tx.chartOfAccount.findFirstOrThrow({ where: { businessId, code: "1000" }, select: { id: true } });
//   await tx.financialAccount.createMany({ data: currencyCodes.map(code => ({ businessId, name: `Cash ${code}`, currency: code, chartAccountId: cashChartAccount.id })) });

//   const year = new Date().getFullYear();
//   await tx.financialPeriod.create({ data: { businessId, name: String(year), startDate: new Date(year, 0, 1), endDate: new Date(year, 11, 31, 23, 59, 59) } });
//   return { branchId: branch.id, adminRoleId };
// }
