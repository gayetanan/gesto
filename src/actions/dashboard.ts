// "use server";
// import { db } from "@/lib/db";
// import { getRequestContext } from "@/lib/context";
// import { faBalances } from "@/lib/ledger";
// import { ledgerRows } from "@/lib/reports";
// import { branchReport } from "@/lib/branchreport";
// import { payables, receivables } from "@/lib/subledgers";

// const asNumber = (value: unknown) => Number(value ?? 0);
// /** Role dashboards (PRD §12): widgets follow the member's permissions, so custom roles get a sensible mix. */
// export async function dashboardData() {
//   const context = await getRequestContext(), permissions = context.perms, businessId = context.businessId, branch = context.member.branchId, primaryCurrency = context.business.primaryCurrency;
//   const start = new Date(); start.setUTCHours(0, 0, 0, 0);
//   const finance = permissions.has("reports:read") && !branch, mine = { businessId: businessId, cashierId: context.userId, createdAt: { gte: start }, status: { not: "CANCELLED" } };
//   const out: Record<string, any> = { business: context.business.name, role: context.member.role.name, currency: primaryCurrency, groups: [] as string[] };

//   if (finance) {
//     out.groups.push("finance");
//     const rows = await ledgerRows(db, { businessId: businessId, mode: "HOME" });
//     const sum = (type: string, sign: 1 | -1) => rows.filter(row => row.type === type).reduce((total, row) => total + sign * (row.debit - row.credit), 0);
//     out.kpi = { revenue: sum("REVENUE", -1), expenses: sum("EXPENSE", 1), assets: sum("ASSET", 1), liabilities: sum("LIABILITY", -1) };
//     const [customers, products, services] = await Promise.all([db.customer.count({ where: { businessId: businessId } }), db.product.count({ where: { businessId: businessId } }), db.service.count({ where: { businessId: businessId } })]);
//     out.counts = { customers, products, services };
//     const [capital, rates, members, ncur] = await Promise.all([db.journalEntry.count({ where: { businessId: businessId, source: "CAPITAL" } }), db.exchangeRate.count({ where: { businessId: businessId } }), db.businessMember.count({ where: { businessId: businessId } }), db.currency.count({ where: { businessId: businessId } })]);
//     out.setup = [{ key: "capital", done: capital > 0, href: "/dashboard/accounting" }, { key: "rates", done: ncur < 2 || rates > 0, href: "/dashboard/currency" }, { key: "products", done: products > 0, href: "/dashboard/inventory" }, { key: "team", done: members > 1, href: "/dashboard/members" }];
//     const since = new Date(); since.setUTCMonth(since.getUTCMonth() - 5, 1); since.setUTCHours(0, 0, 0, 0);
//     const lines = await db.journalEntryLine.findMany({ where: { account: { type: { in: ["REVENUE", "EXPENSE"] } }, entry: { businessId: businessId, date: { gte: since } } }, select: { convertedDebit: true, convertedCredit: true, account: { select: { type: true } }, entry: { select: { date: true } } } });
//     const months = Array.from({ length: 6 }, (_, i) => { const sinceDate = new Date(since); sinceDate.setUTCMonth(since.getUTCMonth() + i); return sinceDate.toISOString().slice(0, 7); });
//     out.chart = months.map(month => ({ month: month, revenue: lines.filter(line => line.account.type === "REVENUE" && line.entry.date.toISOString().slice(0, 7) === month).reduce((total, line) => total + asNumber(line.convertedCredit) - asNumber(line.convertedDebit), 0), expenses: lines.filter(line => line.account.type === "EXPENSE" && line.entry.date.toISOString().slice(0, 7) === month).reduce((total, line) => total + asNumber(line.convertedDebit) - asNumber(line.convertedCredit), 0) }));
//     out.recent = (await db.order.findMany({ where: { businessId: businessId, status: { not: "CANCELLED" } }, orderBy: { createdAt: "desc" }, take: 8 })).map(order => ({ id: order.id, number: order.number, total: asNumber(order.total), date: order.createdAt.toISOString().slice(0, 10), status: order.paymentStatus }));
//   }
//   if (permissions.has("transfers:read") && !branch) {
//     out.groups.push("cash");
//     const [financialAccount, balances] = await Promise.all([db.financialAccount.findMany({ where: { businessId: businessId, active: true }, orderBy: { name: "asc" } }), faBalances(db, businessId)]);
//     out.cash = financialAccount.map(account => ({ name: account.name, currency: account.currency, balance: balances.get(account.id) ?? 0 }));
//   }
//   if (permissions.has("debts:read") && !branch) {
//     out.groups.push("arap");
//     const [payablesValue, receivablesValue, overdueCount] = await Promise.all([payables(db, businessId), receivables(db, businessId), db.debt.count({ where: { businessId: businessId, status: "OVERDUE" } })]);
//     const totalValue = (balances: { currency: string; balance: number }[]) => balances.filter(i => i.currency === primaryCurrency).reduce((total, i) => total + i.balance, 0);
//     out.arap = { ap: totalValue(payablesValue), ar: totalValue(receivablesValue), overdue: overdueCount };
//   }
//   if (permissions.has("purchasing:read")) {
//     out.groups.push("purchasing");
//     const where = { businessId: businessId, ...(branch ? { branchId: branch } : {}) };
//     const [pos, stocks, recent] = await Promise.all([db.purchaseOrder.findMany({ where: { ...where, status: { not: "CANCELLED" } } }), db.stock.findMany({ where: { businessId: businessId, warehouse: branch ? { branchId: branch } : {} }, include: { product: true } }),
//     db.purchaseOrder.findMany({ where, orderBy: { createdAt: "desc" }, take: 5, include: { supplier: true } })]);
//     out.purchasing = {
//       total: pos.filter(purchaseOrder => purchaseOrder.currency === primaryCurrency).reduce((total, purchaseOrder) => total + asNumber(purchaseOrder.receivedValue), 0), pending: pos.filter(purchaseOrder => ["DRAFT", "PENDING_APPROVAL", "APPROVED", "ORDERED", "PARTIALLY_RECEIVED"].includes(purchaseOrder.status)).length,
//       lowStock: stocks.filter(stock => asNumber(stock.product.minStock) > 0 && asNumber(stock.quantity) - asNumber(stock.reserved) <= asNumber(stock.product.minStock)).length,
//       supplierBalance: pos.filter(purchaseOrder => purchaseOrder.currency === primaryCurrency).reduce((total, purchaseOrder) => total + Math.max(0, asNumber(purchaseOrder.receivedValue) - asNumber(purchaseOrder.paid)), 0),
//       recent: recent.map(purchaseOrder => ({ id: purchaseOrder.id, number: purchaseOrder.number, supplier: purchaseOrder.supplier.name, total: asNumber(purchaseOrder.total), currency: purchaseOrder.currency, status: purchaseOrder.status }))
//     };
//   }
//   if (permissions.has("pos_product:create") && !finance) {
//     out.groups.push("cashier");
//     const [today, pending, recent] = await Promise.all([db.order.aggregate({ where: mine, _sum: { total: true }, _count: { _all: true } }), db.order.findMany({ where: { businessId: businessId, cashierId: context.userId, status: { not: "CANCELLED" } }, select: { total: true, paid: true } }),
//     db.order.findMany({ where: { businessId: businessId, cashierId: context.userId }, orderBy: { createdAt: "desc" }, take: 6 })]);
//     out.cashier = { salesToday: asNumber(today._sum.total), ordersToday: today._count._all, pendingPayments: pending.filter(order => asNumber(order.total) > asNumber(order.paid)).length, recent: recent.map(order => ({ id: order.id, number: order.number, total: asNumber(order.total), status: order.paymentStatus })) };
//   }
//   if (permissions.has("pos_service:create") && !finance) {
//     out.groups.push("service");
//     const [rev, statusCounts, mats, pending] = await Promise.all([db.orderItem.aggregate({ where: { kind: "SERVICE", order: mine }, _sum: { total: true } }),
//     db.orderItem.groupBy({ by: ["serviceStatus"], where: { kind: "SERVICE", order: { businessId: businessId, cashierId: context.userId } }, _count: { _all: true } }),
//     db.stockMovement.aggregate({ where: { businessId: businessId, origin: "SERVICE", createdAt: { gte: start } }, _sum: { quantity: true } }),
//     db.order.findMany({ where: { businessId: businessId, cashierId: context.userId, status: { not: "CANCELLED" }, items: { some: { kind: "SERVICE" } } }, select: { total: true, paid: true } })]);
//     const countByStatus = (status: string) => statusCounts.find(group => group.serviceStatus === status)?._count._all ?? 0;
//     out.service = { revenueToday: asNumber(rev._sum.total), pending: countByStatus("PENDING"), inProgress: countByStatus("IN_PROGRESS"), completed: countByStatus("COMPLETED"), materials: asNumber(mats._sum.quantity), pendingPayments: pending.filter(order => asNumber(order.total) > asNumber(order.paid)).length };
//   }
//   if (branch && permissions.has("reports:read")) {
//     out.groups.push("branch");
//     const report = await branchReport(db, { businessId: businessId, branchId: branch });
//     out.branch = { ...(report.branches[0] ?? {}), cashiers: report.cashiers.slice(0, 5) };
//   }
//   return out;
// }
