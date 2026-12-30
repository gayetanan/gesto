// "use server";
// import { AppError } from "@/lib/app-error";
// import { z } from "zod";
// import { revalidatePath } from "next/cache";
// import { db } from "@/lib/db";
// import { getRequestContext } from "@/lib/context";
// import { safe } from "@/lib/safe";
// import { audit } from "@/lib/audit";

// type RequestContext = Awaited<ReturnType<typeof getRequestContext>>;
// const refreshPages = () => { revalidatePath("/dashboard/warehouses"); revalidatePath("/dashboard/inventory"); };
// /** Jwenn yon depo nan antrepriz la, epi nan filyal itilizatè a si li bloke sou youn. */
// async function findWarehouse(context: RequestContext, id: string) { const warehouse = await db.warehouse.findFirstOrThrow({ where: { id, businessId: context.businessId } }); if (context.member.branchId && warehouse.branchId !== context.member.branchId) throw new AppError("FORBIDDEN_BRANCH"); return warehouse; }
// /** Lis depo yo ak filyal yo ak valè stock yo. */
// export async function warehousesData() {
//   const context = await getRequestContext("inventory:read"), branchValue = context.member.branchId ? { branchId: context.member.branchId } : {};
//   const [warehouses, branches, stocks] = await Promise.all([db.warehouse.findMany({ where: { businessId: context.businessId, ...branchValue }, include: { branch: true }, orderBy: [{ branch: { name: "asc" } }, { isDefault: "desc" }, { name: "asc" }] }),
//     db.branch.findMany({ where: { businessId: context.businessId, ...(context.member.branchId ? { id: context.member.branchId } : {}) }, orderBy: { name: "asc" } }),
//     db.stock.findMany({ where: { businessId: context.businessId, warehouse: branchValue } })]);
//   return { currency: context.business.primaryCurrency, canEdit: context.perms.has("inventory:update"), branches: branches.map(branch => ({ id: branch.id, name: branch.name })),
//     rows: warehouses.map(warehouse => { const warehouseStocks = stocks.filter(stock => stock.warehouseId === warehouse.id); return { id: warehouse.id, name: warehouse.name, address: warehouse.address ?? "", branchId: warehouse.branchId, branch: warehouse.branch.name, isDefault: warehouse.isDefault, active: warehouse.active,
//       items: warehouseStocks.filter(stock => Number(stock.quantity) !== 0).length, units: warehouseStocks.reduce((total, item) => total + Number(item.quantity), 0), value: warehouseStocks.reduce((total, item) => total + Number(item.quantity) * Number(item.avgCost), 0) }; }) };
// }
// /** Kreye oswa modifye yon depo. */
// export async function saveWarehouse(input: unknown) {
//   return safe(async () => {
//     const context = await getRequestContext("inventory:update");
//     const data = z.object({ id: z.string().optional(), branchId: z.string(), name: z.string().trim().min(2).max(60), address: z.string().trim().max(200).optional() }).parse(input);
//     if (context.member.branchId && data.branchId !== context.member.branchId) throw new AppError("FORBIDDEN_BRANCH");
//     await db.branch.findFirstOrThrow({ where: { id: data.branchId, businessId: context.businessId } });
//     const duplicate = await db.warehouse.findFirst({ where: { businessId: context.businessId, branchId: data.branchId, name: { equals: data.name, mode: "insensitive" }, ...(data.id ? { id: { not: data.id } } : {}) } });
//     if (duplicate) throw new AppError("A warehouse with this name already exists in the branch");
//     await db.$transaction(async tx => {
//       if (data.id) { const warehouse = await findWarehouse(context, data.id); if (warehouse.branchId !== data.branchId) throw new AppError("A warehouse cannot move to another branch (transfer its stock instead)");
//         await tx.warehouse.update({ where: { id: warehouse.id }, data: { name: data.name, address: data.address || null } }); await audit(tx, context, "WAREHOUSE_UPDATE", "Warehouse", warehouse.id, data); }
//       else { const first = !(await tx.warehouse.count({ where: { branchId: data.branchId, active: true } }));
//         const warehouse = await tx.warehouse.create({ data: { businessId: context.businessId, branchId: data.branchId, name: data.name, address: data.address || null, isDefault: first } }); await audit(tx, context, "WAREHOUSE_CREATE", "Warehouse", warehouse.id, data); }
//     }); refreshPages();
//   });
// }
// /** The default warehouse of a branch is the one POS, services and stock pages use first. */
// export async function setDefaultWarehouse(id: string) {
//   return safe(async () => { const context = await getRequestContext("inventory:update"), warehouse = await findWarehouse(context, id); if (!warehouse.active) throw new AppError("Activate the warehouse first");
//     await db.$transaction(async tx => { await tx.warehouse.updateMany({ where: { branchId: warehouse.branchId }, data: { isDefault: false } }); await tx.warehouse.update({ where: { id }, data: { isDefault: true } }); await audit(tx, context, "WAREHOUSE_DEFAULT", "Warehouse", id); }); refreshPages(); });
// }
// /** Aktive oswa dezaktive yon depo (pa ka dezaktive si li gen stock). */
// export async function toggleWarehouse(id: string) {
//   return safe(async () => { const context = await getRequestContext("inventory:update"), warehouse = await findWarehouse(context, id);
//     if (warehouse.active) {
//       if (warehouse.isDefault) throw new AppError("Choose another default warehouse before deactivating this one");
//       const stockTotals = await db.stock.aggregate({ where: { warehouseId: id }, _sum: { quantity: true, reserved: true } });
//       if (Number(stockTotals._sum.quantity ?? 0) !== 0 || Number(stockTotals._sum.reserved ?? 0) !== 0) throw new AppError("Transfer or adjust all stock out of this warehouse first");
//       if (await db.purchaseOrder.count({ where: { warehouseId: id, status: { in: ["DRAFT", "PENDING_APPROVAL", "APPROVED", "ORDERED", "PARTIALLY_RECEIVED"] } } })) throw new AppError("Open purchase orders deliver to this warehouse");
//     }
//     await db.$transaction(async tx => { await tx.warehouse.update({ where: { id }, data: { active: !warehouse.active } }); await audit(tx, context, warehouse.active ? "WAREHOUSE_DEACTIVATE" : "WAREHOUSE_ACTIVATE", "Warehouse", id); }); refreshPages(); });
// }
