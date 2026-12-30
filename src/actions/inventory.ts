// "use server";
// import { AppError } from "@/lib/app-error";
// import { z } from "zod";
// import { revalidatePath } from "next/cache";
// import { db } from "@/lib/db";
// import { getRequestContext } from "@/lib/context";
// import { safe } from "@/lib/safe";
// import { audit } from "@/lib/audit";
// import { accountIdByCode, postEntry } from "@/lib/accounting";
// import { stockIn, transferStock } from "@/lib/inventory";
// import { adjustStockPosted } from "@/lib/inventoryops";
// import { getPolicy, dryRun, requestApproval } from "@/lib/approvals";
// import { needsApproval, APPROVAL_TYPES } from "@/lib/approvalpolicy";


// type RequestContext = Awaited<ReturnType<typeof getRequestContext>>;
// /** Warehouse chosen on the page (validated: same business, active for writes, and inside the member's branch when bound). Defaults to the branch's default warehouse. */
// async function pickWarehouse(context: RequestContext, id?: string, write = false) {
//   if (!id) return db.warehouse.findUniqueOrThrow({ where: { id: context.warehouseId } });
//   const warehouse = await db.warehouse.findFirst({ where: { id, businessId: context.businessId } });
//   if (!warehouse) throw new AppError("Warehouse not found");
//   if (context.member.branchId && warehouse.branchId !== context.member.branchId) throw new AppError("FORBIDDEN_BRANCH");
//   if (write && !warehouse.active) throw new AppError("This warehouse is inactive");
//   return warehouse;
// }
// /** Verifye yon pwodui ka gen stock (pa yon pwodui paran ki gen varyant). */
// async function stockableProduct(tx: { product: typeof db.product }, businessId: string, id: string) {
//   const product = await tx.product.findFirstOrThrow({ where: { id, businessId }, include: { _count: { select: { children: true } } } });
//   if (product._count.children) throw new AppError("This product has variants – manage stock on each variant");
//   return product;
// }

// /** Lis pwodui yo ak kantite stock nan depo ki chwazi a. */
// export async function listInventory(warehouseId?: string) {
//   const context = await getRequestContext("inventory:read"), warehouseValue = await pickWarehouse(context, warehouseId);
//   const [products, warehouses] = await Promise.all([
//     db.product.findMany({ where: { businessId: context.businessId }, include: { category: true, stocks: { where: { warehouseId: warehouseValue.id } }, _count: { select: { children: true } } }, orderBy: { name: "asc" } }),
//     db.warehouse.findMany({ where: { businessId: context.businessId, active: true }, include: { branch: true }, orderBy: [{ branch: { name: "asc" } }, { isDefault: "desc" }, { name: "asc" }] }),
//   ]);
//   const toProductRow = (product: (typeof products)[number]) => { const stock = product.stocks[0]; return { id: product.id, name: product.name, sku: product.sku, barcode: product.barcode ?? "", category: product.category?.name ?? "", description: product.description ?? "", unit: product.unit, active: product.active,
//     parentId: product.parentId ?? "", isGroup: product._count.children > 0, attributes: (product.attributes ?? null) as Record<string, string> | null,
//     price: Number(product.sellingPrice), cost: Number(product.purchasePrice), taxable: product.taxable, image: product.image ? `/api/product-image/${product.id}` : "", qty: Number(stock?.quantity ?? 0), reserved: Number(stock?.reserved ?? 0), avgCost: Number(stock?.avgCost ?? 0), min: Number(product.minStock) }; };
//   const all = products.map(toProductRow), byParent = new Map<string, typeof all>();
//   for (const row of all) if (row.parentId) byParent.set(row.parentId, [...(byParent.get(row.parentId) ?? []), row]);
//   const rows = all.filter(row => !row.parentId).flatMap(row => [row, ...(byParent.get(row.id) ?? [])]); // each group followed by its variants
//   for (const rowValue of all) if (rowValue.parentId && !all.some(row => row.id === rowValue.parentId)) rows.push(rowValue);
//   return {
//     warehouseId: warehouseValue.id, currency: context.business.primaryCurrency,
//     canCreate: context.perms.has("inventory:create"), canUpdate: context.perms.has("inventory:update"), canTransfer: context.perms.has("inventory:update"),
//     warehouses: warehouses.filter(warehouse => !context.member.branchId || warehouse.branchId === context.member.branchId).map(warehouse => ({ id: warehouse.id, name: `${warehouse.branch.name} – ${warehouse.name}` })),
//     transferTargets: warehouses.filter(warehouse => warehouse.id !== warehouseValue.id && (!context.member.branchId || warehouse.branchId === context.member.branchId)).map(warehouse => ({ id: warehouse.id, name: `${warehouse.branch.name} – ${warehouse.name}` })),
//     rows,
//   };
// }

// const productSchema = z.object({ name: z.string().min(1), sku: z.string().min(1), barcode: z.string().optional(), category: z.string().optional(),
//   sellingPrice: z.coerce.number().positive(), purchasePrice: z.coerce.number().min(0).default(0), minStock: z.coerce.number().min(0).default(0) });
// /** Kreye yon nouvo pwodui nan envantè a. */
// export async function createProduct(input: unknown) {
//   return safe(async () => {
//     const context = await getRequestContext("inventory:create"); const data = productSchema.parse(input);
//     if (await db.product.findUnique({ where: { businessId_sku: { businessId: context.businessId, sku: data.sku } } })) throw new AppError("SKU already exists");
//     const categoryId = data.category?.trim() ? (await db.productCategory.upsert({ where: { businessId_name: { businessId: context.businessId, name: data.category.trim() } }, update: {}, create: { businessId: context.businessId, name: data.category.trim() } })).id : undefined;
//     const productValue = await db.$transaction(async tx => {
//       const product = await tx.product.create({ data: { businessId: context.businessId, categoryId, name: data.name, sku: data.sku, barcode: data.barcode || null, sellingPrice: data.sellingPrice, purchasePrice: data.purchasePrice, minStock: data.minStock } });
//       await audit(tx, context, "CREATE", "Product", product.id, data); return product;
//     });
//     revalidatePath("/dashboard/inventory"); return { id: productValue.id };
//   });
// }

// const stockInSchema = z.object({ productId: z.string(), warehouseId: z.string().optional(), qty: z.coerce.number().positive(), unitCost: z.coerce.number().min(0) });
// /** Opening/manual stock-in: Dr Inventory / Cr Owner Capital (purchase receiving comes with the Purchasing module). */
// export async function stockInManual(input: unknown) {
//   return safe(async () => {
//     const context = await getRequestContext("inventory:create"); const data = stockInSchema.parse(input), warehouse = await pickWarehouse(context, data.warehouseId, true);
//     await db.$transaction(async tx => {
//       const product = await stockableProduct(tx, context.businessId, data.productId);
//       await stockIn(tx, { businessId: context.businessId, warehouseId: warehouse.id, productId: product.id, qty: data.qty, unitCost: data.unitCost, origin: "MANUAL", userId: context.userId });
//       const value = data.qty * data.unitCost;
//       if (value > 0) await postEntry(tx, { businessId: context.businessId, branchId: warehouse.branchId, description: `Stock in ${product.sku}`, source: "STOCK_IN", sourceId: product.id, createdBy: context.userId, lines: [
//         { accountId: await accountIdByCode(tx, context.businessId, "1200"), debit: value, currency: context.business.primaryCurrency }, { accountId: await accountIdByCode(tx, context.businessId, "3000"), credit: value, currency: context.business.primaryCurrency }] });
//       await audit(tx, context, "STOCK_IN", "Product", product.id, data);
//     });
//     revalidatePath("/dashboard/inventory");
//   });
// }

// const adjustSchema = z.object({ productId: z.string(), warehouseId: z.string().optional(), delta: z.coerce.number().refine(quantity => quantity !== 0), reason: z.string().min(3) });
// /** Ajiste stock yon pwodui (pèt, kase, korije); ka bezwen apwobasyon. */
// export async function adjustStockAction(input: unknown) {
//   return safe(async () => {
//     const context = await getRequestContext("inventory:update"); const data = adjustSchema.parse(input), warehouse = await pickWarehouse(context, data.warehouseId, true);
//     const payload = { warehouseId: warehouse.id, productId: data.productId, delta: data.delta, reason: data.reason }, policy = await getPolicy(db, context.businessId), can = context.perms.has(APPROVAL_TYPES.STOCK_ADJUST.perm);
//     if (policy.stockAdjustments && !can) {
//       const simulation = await dryRun(db, tx => adjustStockPosted(tx, { ...payload, businessId: context.businessId, userId: context.userId })); // proves the stock exists; gives the value
//       if (needsApproval("STOCK_ADJUST", policy, simulation.value, can)) {
//         const approvalRequest = await db.$transaction(tx => requestApproval(tx, { businessId: context.businessId, branchId: warehouse.branchId, type: "STOCK_ADJUST", entityId: data.productId, payload, requestedBy: context.userId, reason: data.reason,
//           summary: `Stock adjustment ${simulation.sku} ${data.delta > 0 ? "+" : ""}${data.delta} @ ${warehouse.name} (value ${simulation.value.toFixed(2)} ${context.business.primaryCurrency})`, amount: Math.abs(simulation.value), currency: context.business.primaryCurrency }));
//         revalidatePath("/dashboard/approvals"); return { pending: true as const, approvalId: approvalRequest.id };
//       }
//     }
//     await db.$transaction(async tx => { const result = await adjustStockPosted(tx, { ...payload, businessId: context.businessId, userId: context.userId }); await audit(tx, context, "STOCK_ADJUST", "Product", data.productId, { delta: data.delta, value: result.value }, data.reason); });
//     revalidatePath("/dashboard/inventory");
//   });
// }

// const transferSchema = z.object({ productId: z.string(), warehouseId: z.string().optional(), toWarehouseId: z.string(), qty: z.coerce.number().positive() });
// /** Transfere stock yon pwodui soti nan yon depo ale nan yon lòt. */
// export async function transferStockAction(input: unknown) {
//   return safe(async () => {
//     const context = await getRequestContext("inventory:update"); const data = transferSchema.parse(input);
//     const [from, to] = [await pickWarehouse(context, data.warehouseId, true), await pickWarehouse(context, data.toWarehouseId, true)]; // branch-bound members: both warehouses must be in their branch
//     await db.$transaction(async tx => {
//       const product = await stockableProduct(tx, context.businessId, data.productId), destination = to;
//       await transferStock(tx, { businessId: context.businessId, fromWarehouseId: from.id, toWarehouseId: destination.id, productId: product.id, qty: data.qty, userId: context.userId });
//       await audit(tx, context, "STOCK_TRANSFER", "Product", product.id, data);
//     });
//     revalidatePath("/dashboard/inventory");
//   });
// }

// /** Count sheet: every stockable product of the warehouse with its system quantity. */
// export async function countSheet(warehouseId?: string) {
//   const context = await getRequestContext("inventory:read"), warehouseValue = await pickWarehouse(context, warehouseId);
//   const [products, warehouses] = await Promise.all([db.product.findMany({ where: { businessId: context.businessId, active: true, children: { none: {} } }, include: { stocks: { where: { warehouseId: warehouseValue.id } }, category: true }, orderBy: [{ category: { name: "asc" } }, { name: "asc" }] }),
//     db.warehouse.findMany({ where: { businessId: context.businessId, active: true, ...(context.member.branchId ? { branchId: context.member.branchId } : {}) }, include: { branch: true } })]);
//   return { warehouseId: warehouseValue.id, canPost: context.perms.has("inventory:update"), warehouses: warehouses.map(warehouse => ({ id: warehouse.id, name: `${warehouse.branch.name} – ${warehouse.name}` })),
//     rows: products.map(product => ({ id: product.id, name: product.name, sku: product.sku, barcode: product.barcode ?? "", category: product.category?.name ?? "", unit: product.unit, system: Number(product.stocks[0]?.quantity ?? 0), reserved: Number(product.stocks[0]?.reserved ?? 0), avgCost: Number(product.stocks[0]?.avgCost ?? 0) })) };
// }
// /** Post a physical count. Variances become stock adjustments (with journal entries); when the approval policy covers stock adjustments, non-approvers send the whole count for approval. */
// export async function submitStockCount(input: unknown) {
//   return safe(async () => {
//     const context = await getRequestContext("inventory:update");
//     const data = z.object({ warehouseId: z.string(), note: z.string().trim().max(200).default(""), lines: z.array(z.object({ productId: z.string(), counted: z.coerce.number().min(0), systemQty: z.coerce.number() })).min(1).max(5000) }).parse(input);
//     const warehouse = await pickWarehouse(context, data.warehouseId, true), date = new Date().toISOString().slice(0, 10), payload = { warehouseId: warehouse.id, note: data.note, lines: data.lines, date };
//     const { countDeltas, applyStockCount } = await import("@/lib/stockcount"); if (!countDeltas(data.lines).length) throw new AppError("No differences to post");
//     const policy = await getPolicy(db, context.businessId), can = context.perms.has(APPROVAL_TYPES.STOCK_COUNT.perm);
//     if (policy.stockAdjustments && !can) {
//       const simulation = await dryRun(db, tx => applyStockCount(tx, { ...payload, businessId: context.businessId, userId: context.userId }));
//       if (needsApproval("STOCK_COUNT", policy, simulation.lines.reduce((total, line) => total + Math.abs(line.value), 0), can)) {
//         const approvalRequest = await db.$transaction(tx => requestApproval(tx, { businessId: context.businessId, branchId: warehouse.branchId, type: "STOCK_COUNT", entityId: warehouse.id, payload, requestedBy: context.userId, reason: data.note,
//           summary: `Stock count ${warehouse.name} ${date}: ${simulation.lines.length} variance(s), net value ${simulation.value.toFixed(2)} ${context.business.primaryCurrency}`, amount: Math.abs(simulation.value), currency: context.business.primaryCurrency }));
//         revalidatePath("/dashboard/approvals"); return { pending: true as const, approvalId: approvalRequest.id, adjusted: 0, value: 0 };
//       }
//     }
//     const resultValue = await db.$transaction(async tx => { const result = await applyStockCount(tx, { ...payload, businessId: context.businessId, userId: context.userId }); await audit(tx, context, "STOCK_COUNT", "Warehouse", warehouse.id, { lines: result.lines.length, value: result.value }, data.note); return result; }, { timeout: 60000 });
//     revalidatePath("/dashboard/inventory"); return { adjusted: resultValue.lines.length, value: resultValue.value };
//   });
// }
