// "use server";
// import { z } from "zod";
// import { db } from "@/lib/db";
// import { getRequestContext } from "@/lib/context";
// import { safe } from "@/lib/safe";
// import { audit } from "@/lib/audit";
// import { createOrder, addPayment } from "@/lib/sales";
// import { parseTaxSettings } from "@/lib/tax";
// import { checkLowStock } from "@/lib/notify";
// import { emitEvent } from "@/lib/webhooks";
// import { cashAccountScope } from "@/lib/cashaccess";

// /** Chaje katalòg POS la: pwodui, pri, stock, kliyan, kont pou peye. */
// export async function posCatalog() {
//   const context = await getRequestContext("pos_product:read");
//   const primaryCurrency = context.business.primaryCurrency;
//   const [products, accounts, customers] = await Promise.all([
//     db.product.findMany({ where: { businessId: context.businessId, active: true, children: { none: {} } }, include: { category: true, stocks: { where: { warehouseId: context.warehouseId } } }, orderBy: { name: "asc" } }),
//     db.financialAccount.findMany({ where: { businessId: context.businessId, currency: primaryCurrency, active: true, ...cashAccountScope(context.branchId) } }),
//     db.customer.findMany({ where: { businessId: context.businessId }, orderBy: { name: "asc" }, take: 500 }),
//   ]);
//   return { businessName: context.business.name, currency: primaryCurrency, canDiscount: context.perms.has("pos_product:update"), tax: parseTaxSettings((await db.businessSetting.findUnique({ where: { businessId_key: { businessId: context.businessId, key: "tax" } } }))?.value),
//     products: products.map(product => { const stock = product.stocks[0]; return { id: product.id, name: product.name, sku: product.sku, barcode: product.barcode ?? "", category: product.category?.name ?? "", price: Number(product.sellingPrice), taxable: product.taxable, image: product.image ? `/api/product-image/${product.id}` : "", available: Number(stock?.quantity ?? 0) - Number(stock?.reserved ?? 0) }; }),
//     accounts: accounts.map(account => ({ id: account.id, name: account.name })), customers: customers.map(customer => ({ id: customer.id, name: customer.name })) };
// }

// /** Kreye yon kliyan rapid depi POS la. */
// export async function quickCustomer(input: unknown) {
//   return safe(async () => {
//     const context = await getRequestContext("sales:create");
//     const data = z.object({ name: z.string().min(2), phone: z.string().optional() }).parse(input);
//     const customer = await db.customer.create({ data: { businessId: context.businessId, name: data.name, phone: data.phone } });
//     await emitEvent(context.businessId, "customer.created", { id: customer.id, name: customer.name });
//     return { id: customer.id, name: customer.name };
//   });
// }

// const checkoutSchema = z.object({ items: z.array(z.object({ productId: z.string(), qty: z.number().positive() })).min(1), customerId: z.string().optional(),
//   discount: z.number().min(0).default(0), payments: z.array(z.object({ financialAccountId: z.string(), amount: z.number().positive() })).default([]) });
// /** Prices are read from the DB (never trusted from the client). Stock decreases, COGS + revenue entries and payments are posted atomically. */
// export async function checkout(input: unknown) {
//   return safe(async () => {
//     const context = await getRequestContext("pos_product:create"); const data = checkoutSchema.parse(input);
//     if (data.discount > 0 && !context.perms.has("pos_product:update")) throw new Error("FORBIDDEN: discount");
//     const res = await db.$transaction(async tx => {
//       const ids = [...new Set(data.items.map(i => i.productId))];
//       const prods = await tx.product.findMany({ where: { id: { in: ids }, businessId: context.businessId, active: true, children: { none: {} } } });
//       if (prods.length !== ids.length) throw new Error("Invalid product in cart");
//       const byId = new Map(prods.map(product => [product.id, product]));
//       const items = data.items.map(i => ({ kind: "PRODUCT" as const, productId: i.productId, description: byId.get(i.productId)!.name, qty: i.qty, unitPrice: Number(byId.get(i.productId)!.sellingPrice), taxable: byId.get(i.productId)!.taxable }));
//       const subtotal = items.reduce((total, i) => total + i.qty * i.unitPrice, 0);
//       if (data.discount > subtotal) throw new Error("Discount exceeds subtotal");
//       if (data.customerId) await tx.customer.findFirstOrThrow({ where: { id: data.customerId, businessId: context.businessId } });
//       const fids = [...new Set(data.payments.map(payment => payment.financialAccountId))];
//       if ((await tx.financialAccount.count({ where: { id: { in: fids }, businessId: context.businessId } })) !== fids.length) throw new Error("Invalid payment account");
//       const tax = parseTaxSettings((await tx.businessSetting.findUnique({ where: { businessId_key: { businessId: context.businessId, key: "tax" } } }))?.value);
//       const order = await createOrder(tx, { businessId: context.businessId, branchId: context.branchId, warehouseId: context.warehouseId, cashierId: context.userId, customerId: data.customerId, currency: context.business.primaryCurrency, items, discount: data.discount, tax });
//       for (const payment of data.payments) await addPayment(tx, { orderId: order.id, amount: payment.amount, financialAccountId: payment.financialAccountId, userId: context.userId });
//       await checkLowStock(tx, context.businessId, context.warehouseId, ids);
//       await audit(tx, context, "POS_SALE", "Order", order.id, { number: order.number, total: order.total.toString() });
//       return { orderId: order.id, number: order.number };
//     }, { timeout: 20000 });
//     await emitEvent(context.businessId, "order.created", { id: res.orderId, number: res.number, channel: "pos_product" });
//     return res;
//   });
// }
