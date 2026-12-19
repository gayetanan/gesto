import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { bootstrapBusiness } from "../src/lib/setup";
import { seedPermissionCatalog } from "../src/lib/permissions";
import { postEntry } from "../src/lib/accounting";
import { stockIn } from "../src/lib/inventory";
import { createOrder, addPayment } from "../src/lib/sales";
import { returnToSupplier } from "../src/lib/purchasereturn";
import { postRevaluation } from "../src/lib/revaluation";
import { createRun, postRun, payRun } from "../src/lib/payroll";
import { buildCombos } from "../src/lib/variants";
import { createExchange } from "../src/lib/exchange";
import { createExpense, createTransfer, createAsset, runDepreciation, payDebt } from "../src/lib/finance";
import { completeService } from "../src/lib/services";
import { createPO, addExpense, payPurchaseOrder, createReceipt, validateReceipt } from "../src/lib/purchasing";
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const PASSWORD = "Demo@12345"; // DEV ONLY

async function main() {
  const hash = await bcrypt.hash(PASSWORD, 12);
  const makeUser = (name: string, email: string) => db.user.upsert({ where: { email }, update: {}, create: { name, email, password: hash } });
  const admin = await makeUser("Admin XYZ", "admin@xyz.test");
  const staff: Record<string, any> = {};
  for (const [role, email] of [["Accounting","accounting@xyz.test"],["Purchasing Manager","purchasing@xyz.test"],["Product Cashier","cashier1@xyz.test"],["Product Cashier","cashier2@xyz.test"],["Service Cashier","service1@xyz.test"],["Service Cashier","service2@xyz.test"],["Branch Manager","manager.delmas@xyz.test"],["Branch Manager","manager.pv@xyz.test"]] as const)
    staff[email] = { user: await makeUser(email.split("@")[0], email), role };

  await db.business.deleteMany({ where: { name: "XYZ Enterprise", ownerId: admin.id } });
  const business = await db.business.create({ data: { name: "XYZ Enterprise", ownerId: admin.id, primaryCurrency: "HTG", country: "HT" } });
  await seedPermissionCatalog(db);
  const { branchId } = await bootstrapBusiness(db as any, business.id, admin.id, "HTG", ["USD"]);
  const businessId = business.id;
  const delmas = await db.branch.update({ where: { id: branchId }, data: { name: "Delmas" } });
  const branch = await db.branch.create({ data: { businessId: businessId, name: "Pétion-Ville" } });
  const warehouseItem = (await db.warehouse.findFirst({ where: { branchId: delmas.id } }))!;
  await db.warehouse.update({ where: { id: warehouseItem.id }, data: { name: "Delmas Warehouse" } });
  const warehouseValue = await db.warehouse.create({ data: { businessId: businessId, branchId: branch.id, name: "PV Warehouse", isDefault: true } });
  for (const [email, seedUser] of Object.entries(staff)) {
    const role = await db.role.findFirstOrThrow({ where: { businessId: businessId, name: seedUser.role } });
    await db.businessMember.create({ data: { businessId: businessId, userId: seedUser.user.id, roleId: role.id, branchId: email.includes("pv") || email.endsWith("2@xyz.test") ? branch.id : delmas.id } });
  }
  const chartAccount = async (code: string) => (await db.chartOfAccount.findUniqueOrThrow({ where: { businessId_code: { businessId: businessId, code } } })).id;
  const cash = await chartAccount("1000");
  const financialAccounts: Record<string, string> = {};
  for (const [name, currencyCode] of [["BUH GDES","HTG"],["MonCash","HTG"],["NatCash","HTG"],["Cash HTG","HTG"],["BUH USD","USD"],["Cash USD","USD"]])
    financialAccounts[name] = (await db.financialAccount.upsert({ where: { businessId_name: { businessId: businessId, name } }, update: {}, create: { businessId: businessId, name, currency: currencyCode, chartAccountId: cash } })).id;
  await db.exchangeRate.create({ data: { businessId: businessId, fromCode: "USD", toCode: "HTG", rate: 131.5, effectiveDate: new Date("2020-01-01"), createdBy: admin.id } });

  // Initial capital: 50,000 HTG + 1,000 USD, initial debt 400 USD. Capital = assets - debt.
  const USD_TO_HTG_RATE = 131.5;
  await postEntry(db as any, { businessId: businessId, description: "Initial capital & opening balances", source: "CAPITAL", createdBy: admin.id, lines: [
    ...([["BUH GDES", 25000, "HTG"], ["MonCash", 15000, "HTG"], ["NatCash", 5000, "HTG"], ["Cash HTG", 5000, "HTG"], ["BUH USD", 800, "USD"], ["Cash USD", 200, "USD"]] as [string, number, string][])
      .map(([accountName, amount, currencyCode]) => ({ accountId: cash, debit: amount, currency: currencyCode, rate: currencyCode === "USD" ? USD_TO_HTG_RATE : 1, financialAccountId: financialAccounts[accountName] })),
    { accountId: await chartAccount("2000"), credit: 400, currency: "USD", rate: USD_TO_HTG_RATE },
    { accountId: await chartAccount("3000"), credit: 50000 + 1000 * USD_TO_HTG_RATE - 400 * USD_TO_HTG_RATE, currency: "HTG" }] });
  await db.debt.create({ data: { businessId: businessId, kind: "PAYABLE", partyName: "Initial supplier debt", amount: 400, currency: "USD" } });

  const cat = await db.productCategory.create({ data: { businessId: businessId, name: "Glassware" } });
  const makeProduct = (name: string, sku: string, price: number) => db.product.create({ data: { businessId: businessId, name, sku, categoryId: cat.id, sellingPrice: price, purchasePrice: price * 0.6, minStock: 10 } });
  const goblet = await makeProduct("Goblè vè", "GOB-001", 250);
  const pack = await makeProduct("Anbalaj kado", "PKG-001", 50);
  for (const warehouse of [warehouseItem, warehouseValue]) {
    await stockIn(db as any, { businessId: businessId, warehouseId: warehouse.id, productId: goblet.id, qty: 100, unitCost: 150, extraCost: 500, origin: "OPENING", userId: admin.id });
    await stockIn(db as any, { businessId: businessId, warehouseId: warehouse.id, productId: pack.id, qty: 100, unitCost: 30, origin: "OPENING", userId: admin.id });
  }
  const service = await db.service.create({ data: { businessId: businessId, name: "Pèsonalizasyon goblè", code: "SRV-PERS", defaultPrice: 300, materials: { create: [{ productId: goblet.id, quantity: 1, mode: "VARIABLE" }, { productId: pack.id, quantity: 1, mode: "VARIABLE" }] } } });
  const cust = await db.customer.create({ data: { businessId: businessId, name: "Marie Joseph", email: "marie@example.test", phone: "+509 0000 0000" } });
  const supplier = await db.supplier.create({ data: { businessId: businessId, name: "Verre Haiti SA" } });

  // Combined order: 2 goblets sold + 3 customized, partial payments
  const order = await createOrder(db as any, { businessId: businessId, branchId: delmas.id, warehouseId: warehouseItem.id, cashierId: admin.id, customerId: cust.id, currency: "HTG", items: [
    { kind: "PRODUCT", productId: goblet.id, qty: 2, unitPrice: 250 },
    { kind: "SERVICE", serviceId: service.id, qty: 3, unitPrice: 300, description: "Pèsonalizasyon", materials: [{ productId: goblet.id, qty: 3 }, { productId: pack.id, qty: 3 }] }] });
  await addPayment(db as any, { orderId: order.id, amount: 500, financialAccountId: financialAccounts["Cash HTG"], userId: admin.id });
  await addPayment(db as any, { orderId: order.id, amount: 400, financialAccountId: financialAccounts["MonCash"], userId: admin.id });
  // Service demo: complete the customization (consumes 3 goblets + 3 packages, books COGS)
  const svcItem = await db.orderItem.findFirstOrThrow({ where: { orderId: order.id, kind: "SERVICE" } });
  await completeService(db as any, { orderItemId: svcItem.id, businessId: businessId, userId: admin.id });
  // Purchasing demo: PO 50 goblets @150, extra expense 500 (transport), receive 30, pay 2,000
  const purchaseOrder = await createPO(db as any, { businessId: businessId, warehouseId: warehouseItem.id, supplierId: supplier.id, currency: "HTG", paymentType: "CREDIT", userId: admin.id, items: [{ productId: goblet.id, quantity: 50, unitCost: 150 }] });
  await db.purchaseOrder.update({ where: { id: purchaseOrder.id }, data: { status: "ORDERED", approvedBy: admin.id } });
  await addExpense(db as any, { orderId: purchaseOrder.id, businessId: businessId, description: "Transport", amount: 500, financialAccountId: financialAccounts["Cash HTG"], userId: admin.id });
  const poItem = (await db.purchaseOrderItem.findFirstOrThrow({ where: { orderId: purchaseOrder.id } }));
  const receipt = await createReceipt(db as any, { orderId: purchaseOrder.id, businessId: businessId, userId: admin.id, items: [{ orderItemId: poItem.id, qty: 30 }] });
  await validateReceipt(db as any, { receiptId: receipt.id, businessId: businessId, userId: admin.id });
  await payPurchaseOrder(db as any, { orderId: purchaseOrder.id, businessId: businessId, amount: 2000, financialAccountId: financialAccounts["BUH GDES"], userId: admin.id });
  // Finance demo: expense, transfer, asset + depreciation, partial payment of the initial USD debt
  await createExpense(db as any, { businessId: businessId, branchId: delmas.id, category: "Rent", amount: 5000, financialAccountId: financialAccounts["BUH GDES"], description: "Loyer Delmas", userId: admin.id, canApprove: true });
  await createTransfer(db as any, { businessId: businessId, sourceId: financialAccounts["BUH GDES"], destId: financialAccounts["MonCash"], amount: 2000, fee: 25, userId: admin.id });
  const threeMonthsAgo = new Date(); threeMonthsAgo.setUTCMonth(threeMonthsAgo.getUTCMonth() - 3);
  await createAsset(db as any, { businessId: businessId, name: "Laptop", cost: 60000, acquiredAt: threeMonthsAgo, lifeMonths: 36, residual: 6000, method: "STRAIGHT_LINE", financialAccountId: financialAccounts["BUH GDES"], userId: admin.id });
  await runDepreciation(db as any, { businessId: businessId, upTo: new Date(), userId: admin.id });
  const initDebt = await db.debt.findFirstOrThrow({ where: { businessId: businessId } });
  await payDebt(db as any, { debtId: initDebt.id, businessId: businessId, amount: 100, financialAccountId: financialAccounts["Cash USD"], userId: admin.id });
  // Currency exchange demo: 100 USD -> HTG at 132 (system rate 131.5 => FX gain 50 HTG)
  await createExchange(db as any, { businessId: businessId, sourceId: financialAccounts["BUH USD"], destId: financialAccounts["BUH GDES"], amount: 100, rate: 132, userId: admin.id });
  // Supplier return (2 goblets back to the supplier) + period-end revaluation of USD accounts
  await returnToSupplier(db as any, { orderId: purchaseOrder.id, businessId: businessId, userId: admin.id, notes: "Damaged", items: [{ orderItemId: poItem.id, qty: 2 }] });
  await postRevaluation(db as any, { businessId: businessId, asOf: new Date(), userId: admin.id });
  // Payroll demo: 2 employees, previous month run posted and paid
  await db.employee.createMany({ data: [{ businessId: businessId, branchId: delmas.id, code: "E001", name: "Jean Baptiste", position: "Cashier", hireDate: new Date("2025-01-05"), baseSalary: 15000, deductionPct: 6 },
    { businessId: businessId, branchId: branch.id, code: "E002", name: "Marie Louis", position: "Branch manager", hireDate: new Date("2025-01-05"), baseSalary: 25000, deductionPct: 6 }] });
  const purchaseDate = new Date(); purchaseDate.setUTCMonth(purchaseDate.getUTCMonth() - 1); const period = purchaseDate.toISOString().slice(0, 7);
  const prun = await createRun(db as any, { businessId: businessId, period, userId: admin.id });
  await postRun(db as any, { runId: prun.id, businessId: businessId, userId: admin.id });
  await payRun(db as any, { runId: prun.id, businessId: businessId, userId: admin.id, financialAccountId: financialAccounts["MonCash"] });
  // Inventory demo: second Delmas warehouse + a product with variants (Color × Size), stock on two variants
  await db.warehouse.create({ data: { businessId: businessId, branchId: delmas.id, name: "Delmas Reserve" } });
  const shirt = await db.product.create({ data: { businessId: businessId, categoryId: cat.id, name: "T-shirt ABC", sku: "TSH", sellingPrice: 900, purchasePrice: 450, minStock: 3 } });
  for (const combination of buildCombos([{ name: "Color", values: ["Red", "Blue"] }, { name: "Size", values: ["S", "M"] }])) {
    const product = await db.product.create({ data: { businessId: businessId, categoryId: cat.id, parentId: shirt.id, attributes: combination.attrs, name: `T-shirt ABC – ${combination.label}`, sku: `TSH-${combination.skuSuffix}`, sellingPrice: 900, purchasePrice: 450, minStock: 3 } });
    if (combination.attrs.Size === "M") await stockIn(db as any, { businessId: businessId, warehouseId: warehouseItem.id, productId: product.id, qty: 12, unitCost: 450, origin: "OPENING", userId: admin.id });
  }
  console.log("Seed OK. Login: admin@xyz.test /", PASSWORD);
}
main().finally(() => db.$disconnect());
