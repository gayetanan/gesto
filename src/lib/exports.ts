// import type { Tx } from "./ledger";
// export const ENTITIES = {
//   products: { exp: "inventory:export", imp: "inventory:create" }, customers: { exp: "sales:export", imp: "sales:create" }, suppliers: { exp: "purchasing:export", imp: "purchasing:create" },
//   expenses: { exp: "expenses:export" }, orders: { exp: "sales:export" }, debts: { exp: "debts:export" }, movements: { exp: "inventory:export" }
// } as const;
// export type Entity = keyof typeof ENTITIES;
// export const TEMPLATES: Record<string, string[]> = { products: ["name", "sku", "barcode", "category", "sellingPrice", "purchasePrice", "minStock"], customers: ["name", "email", "phone", "address", "type"], suppliers: ["name", "email", "phone", "address", "taxId", "contact"] };
// const day = (date: Date | null) => (date ? date.toISOString().slice(0, 10) : "");

// /** Prepare liy pou ekspòte yon tip done (pwodui, kliyan, lavant…). */
// export async function exportRows(db: Tx, businessId: string, entity: Entity, branchId?: string): Promise<{ head: string[]; rows: (string | number)[][] }> {
//   const branch = branchId ? { branchId } : {};
//   switch (entity) {
//     case "products": {
//       const products = await db.product.findMany({ where: { businessId }, include: { category: true } });
//       return { head: TEMPLATES.products, rows: products.map(product => [product.name, product.sku, product.barcode ?? "", product.category?.name ?? "", Number(product.sellingPrice), Number(product.purchasePrice), Number(product.minStock)]) };
//     }
//     case "customers": { const customers = await db.customer.findMany({ where: { businessId } }); return { head: TEMPLATES.customers, rows: customers.map(customer => [customer.name, customer.email ?? "", customer.phone ?? "", customer.address ?? "", customer.type]) }; }
//     case "suppliers": { const suppliers = await db.supplier.findMany({ where: { businessId } }); return { head: TEMPLATES.suppliers, rows: suppliers.map(supplier => [supplier.name, supplier.email ?? "", supplier.phone ?? "", supplier.address ?? "", supplier.taxId ?? "", supplier.contact ?? ""]) }; }
//     case "expenses": {
//       const expenses = await db.expense.findMany({ where: { businessId, ...branch }, orderBy: { date: "desc" } });
//       return { head: ["number", "date", "category", "amount", "currency", "status", "description"], rows: expenses.map(expense => [expense.number, day(expense.date), expense.category, Number(expense.amount), expense.currency, expense.status, expense.description ?? ""]) };
//     }
//     case "orders": {
//       const orders = await db.order.findMany({ where: { businessId, ...branch }, include: { customer: true }, orderBy: { createdAt: "desc" }, take: 20000 });
//       return { head: ["number", "date", "customer", "total", "paid", "currency", "status", "paymentStatus"], rows: orders.map(order => [order.number, day(order.createdAt), order.customer?.name ?? "", Number(order.total), Number(order.paid), order.currency, order.status, order.paymentStatus]) };
//     }
//     case "movements": {
//       const stockMovements = await db.stockMovement.findMany({ where: { businessId, ...(branchId ? { warehouseId: { in: (await db.warehouse.findMany({ where: { businessId, branchId }, select: { id: true } })).map(warehouse => warehouse.id) } } : {}) }, orderBy: { createdAt: "desc" }, take: 20000 });
//       const productSkuById = new Map((await db.product.findMany({ where: { businessId }, select: { id: true, sku: true } })).map(product => [product.id, product.sku])), warehouseNameById = new Map((await db.warehouse.findMany({ where: { businessId }, select: { id: true, name: true } })).map(warehouse => [warehouse.id, warehouse.name]));
//       return { head: ["date", "sku", "warehouse", "type", "origin", "quantity", "unitCost"], rows: stockMovements.map(movement => [movement.createdAt.toISOString(), productSkuById.get(movement.productId) ?? "", warehouseNameById.get(movement.warehouseId) ?? "", movement.type, movement.origin, Number(movement.quantity), Number(movement.unitCost)]) };
//     }
//     case "debts": {
//       const debts = await db.debt.findMany({ where: { businessId } });
//       return { head: ["kind", "party", "amount", "paid", "currency", "dueDate", "status"], rows: debts.map(debt => [debt.kind, debt.partyName, Number(debt.amount), Number(debt.paid), debt.currency, day(debt.dueDate), debt.status]) };
//     }
//   }
// }
