// import type { Tx } from "./ledger";
// import { mergePrefs, dueDateOf, invoiceNumberOf, type BusinessDocDefaults } from "./docprefs";

// export type SaleDoc = {
//   id: string; number: string; invoiceNumber: string; date: string; dueDate: string; status: string; paymentStatus: string; currency: string;
//   business: { id: string; name: string; address: string; phone: string; email: string; taxId: string; hasLogo: boolean; logoKey: string | null };
//   branch: { name: string; address: string; phone: string }; cashier: string;
//   customer: { name: string; email: string; phone: string; address: string } | null;
//   items: { description: string; kind: string; qty: number; unitPrice: number; discount: number; total: number }[];
//   subtotal: number; discount: number; tax: number; total: number; paid: number; balance: number;
//   payments: { date: string; account: string; amount: number; reference: string }[];
//   notes: string; prefs: BusinessDocDefaults;
// };
// /** Everything a receipt / invoice / PDF / email needs, as plain data (tenant + branch scoped). Returns null when not visible to the caller. */
// export async function loadSaleDocument(db: Tx, input: { businessId: string; orderId: string; userId: string; branchId?: string | null }): Promise<SaleDoc | null> {
//   const order = await db.order.findFirst({ where: { id: input.orderId, businessId: input.businessId }, include: { items: true, payments: { orderBy: { date: "asc" } }, customer: true } });
//   if (!order || (input.branchId && order.branchId !== input.branchId)) return null;
//   const [business, branch, cashier, financialAccounts, defaults, mine] = await Promise.all([db.business.findUniqueOrThrow({ where: { id: input.businessId } }), db.branch.findUnique({ where: { id: order.branchId } }), db.user.findUnique({ where: { id: order.cashierId }, select: { name: true } }),
//     db.financialAccount.findMany({ where: { businessId: input.businessId }, select: { id: true, name: true } }), db.businessSetting.findUnique({ where: { businessId_key: { businessId: input.businessId, key: "doc_defaults" } } }),
//     db.cashierPreference.findUnique({ where: { businessId_userId: { businessId: input.businessId, userId: input.userId } } })]);
//   const prefs = mergePrefs(defaults?.value, mine?.config), financialAccountNameById = new Map(financialAccounts.map(financialAccount => [financialAccount.id, financialAccount.name])), formatDate = (date: Date) => date.toISOString().slice(0, 10), toNumber = (value: unknown) => Number(value);
//   return { id: order.id, number: order.number, invoiceNumber: invoiceNumberOf(order.number), date: formatDate(order.createdAt), dueDate: formatDate(dueDateOf(order.createdAt, prefs.dueDays)), status: order.status, paymentStatus: order.paymentStatus, currency: order.currency,
//     business: { id: business.id, name: business.name, address: business.address ?? "", phone: business.phone ?? "", email: business.email ?? "", taxId: business.taxId ?? "", hasLogo: !!business.logo, logoKey: business.logo },
//     branch: { name: branch?.name ?? "", address: branch?.address ?? "", phone: branch?.phone ?? "" }, cashier: cashier?.name ?? "",
//     customer: order.customer ? { name: order.customer.name, email: order.customer.email ?? "", phone: order.customer.phone ?? "", address: order.customer.address ?? "" } : null,
//     items: order.items.map(i => ({ description: i.description ?? "", kind: i.kind, qty: toNumber(i.quantity), unitPrice: toNumber(i.unitPrice), discount: toNumber(i.discount), total: toNumber(i.total) })),
//     subtotal: toNumber(order.subtotal), discount: toNumber(order.discount), tax: toNumber(order.tax), total: toNumber(order.total), paid: toNumber(order.paid), balance: Math.round((toNumber(order.total) - toNumber(order.paid)) * 100) / 100,
//     payments: order.payments.map(payment => ({ date: formatDate(payment.date), account: financialAccountNameById.get(payment.financialAccountId) ?? "", amount: toNumber(payment.amount), reference: payment.reference ?? "" })),
//     notes: [order.notes ?? "", prefs.invoiceNotes].filter(Boolean).join("\n"), prefs };
// }
