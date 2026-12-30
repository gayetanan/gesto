// import { ledgerRows } from "./reports";
// import type { Tx } from "./ledger";
// /** Kalkile chif pa filyal (lavant, COGS, depans, rezilta) pou yon peryòd. */
// export async function branchReport(db: Tx, params: { businessId: string; from?: Date; to?: Date; branchId?: string }) {
//   const branches = await db.branch.findMany({ where: { businessId: params.businessId, ...(params.branchId ? { id: params.branchId } : {}) }, orderBy: { name: "asc" } });
//   const date = { ...(params.from ? { gte: params.from } : {}), ...(params.to ? { lte: params.to } : {}) };
//   const rows = [];
//   for (const branch of branches) {
//     const ledgerLines = await ledgerRows(db, { businessId: params.businessId, from: params.from, to: params.to, branchId: branch.id, mode: "HOME" });
//     const revenue = ledgerLines.filter(row => row.type === "REVENUE").reduce((total, item) => total + item.credit - item.debit, 0);
//     const cogs = ledgerLines.filter(row => row.code === "5000").reduce((total, item) => total + item.debit - item.credit, 0);
//     const expenses = ledgerLines.filter(row => row.type === "EXPENSE" && row.code !== "5000").reduce((total, item) => total + item.debit - item.credit, 0);
//     const stocks = await db.stock.findMany({ where: { businessId: params.businessId, warehouse: { branchId: branch.id } } });
//     rows.push({ id: branch.id, name: branch.name, revenue, cogs, gross: revenue - cogs, expenses, net: revenue - cogs - expenses, inventory: stocks.reduce((total, stock) => total + Number(stock.quantity) * Number(stock.avgCost), 0) });
//   }
//   const salesByCashier = await db.order.groupBy({ by: ["branchId", "cashierId"], where: { businessId: params.businessId, status: { not: "CANCELLED" }, ...(params.branchId ? { branchId: params.branchId } : {}), ...(Object.keys(date).length ? { createdAt: date } : {}) }, _sum: { total: true }, _count: { _all: true } });
//   const users = new Map((await db.user.findMany({ where: { id: { in: salesByCashier.map(group => group.cashierId) } } })).map(user => [user.id, user.name]));
//   const branchNameById = new Map(branches.map(branch => [branch.id, branch.name]));
//   return { branches: rows, cashiers: salesByCashier.filter(group => branchNameById.has(group.branchId)).map(group => ({ branch: branchNameById.get(group.branchId)!, cashier: users.get(group.cashierId) ?? group.cashierId, orders: group._count._all, total: Number(group._sum.total ?? 0) })).sort((left, right) => right.total - left.total) };
// }
