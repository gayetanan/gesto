// "use server";
// import { z } from "zod";
// import { revalidatePath } from "next/cache";
// import { db } from "@/lib/db";
// import { getRequestContext } from "@/lib/context";
// import { safe } from "@/lib/safe";
// import { audit } from "@/lib/audit";
// import { emitEvent } from "@/lib/webhooks";
// import { faBalances } from "@/lib/ledger";
// import { createExpense, decideExpense, reverseExpense, runRecurring, createDebt, payDebt, cancelDebt, refreshOverdue, createTransfer, createAsset, runDepreciation } from "@/lib/finance";
// import { cashAccountScope, assertMemberCashAccounts } from "@/lib/cashaccess";

// type RequestContext = Awaited<ReturnType<typeof getRequestContext>>;
// const day = (date: Date | null) => (date ? date.toISOString().slice(0, 10) : "");
// const branchScope = (context: RequestContext) => (context.member.branchId ? { branchId: context.member.branchId } : {});
// const activeAccountsOf = async (context: RequestContext) => (await db.financialAccount.findMany({ where: { businessId: context.businessId, active: true, ...cashAccountScope(context.member.branchId) }, orderBy: { name: "asc" } })).map(account => ({ id: account.id, name: account.name, currency: account.currency }));
// const refreshPages = (...paths: string[]) => paths.forEach(path => revalidatePath(path));
// const EXPENSE_CATEGORIES = ["Rent", "Electricity", "Internet", "Transportation", "Salaries", "Maintenance", "Marketing", "Administrative", "Other"];

// // ───── Expenses ─────
// export async function expensesData() {
//   const context = await getRequestContext("expenses:read");
//   const [rows, accounts, branches, recurring, threshold] = await Promise.all([
//     db.expense.findMany({ where: { businessId: context.businessId, ...branchScope(context) }, orderBy: { date: "desc" }, take: 300 }), activeAccountsOf(context),
//     db.branch.findMany({ where: { businessId: context.businessId, ...(context.member.branchId ? { id: context.member.branchId } : {}) } }),
//     db.recurringExpense.findMany({ where: { businessId: context.businessId }, orderBy: { nextRunAt: "asc" } }),
//     db.businessSetting.findUnique({ where: { businessId_key: { businessId: context.businessId, key: "expense_approval_threshold" } } })]);
//   const accountNameById = new Map(accounts.map(account => [account.id, account.name])), branchNameById = new Map(branches.map(branch => [branch.id, branch.name]));
//   return { categories: EXPENSE_CATEGORIES, accounts, branches: branches.map(branch => ({ id: branch.id, name: branch.name })), defaultBranch: context.branchId, primary: context.business.primaryCurrency, threshold: threshold ? Number(threshold.value) : 0,
//     flags: { create: context.perms.has("expenses:create"), approve: context.perms.has("expenses:approve"), cancel: context.perms.has("expenses:cancel"), settings: context.perms.has("business:update") },
//     rows: rows.map(expense => ({ id: expense.id, number: expense.number, date: day(expense.date), category: expense.category, amount: Number(expense.amount), currency: expense.currency, account: accountNameById.get(expense.financialAccountId) ?? "", branch: branchNameById.get(expense.branchId ?? "") ?? "", description: expense.description ?? "", status: expense.status })),
//     recurring: recurring.map(recurring => ({ id: recurring.id, category: recurring.category, amount: Number(recurring.amount), frequency: recurring.frequency, next: day(recurring.nextRunAt), active: recurring.active, account: accountNameById.get(recurring.financialAccountId) ?? "" })) };
// }
// const expenseSchema = z.object({ category: z.string().min(2), amount: z.coerce.number().positive(), financialAccountId: z.string(), branchId: z.string().optional(), description: z.string().optional(), date: z.string().optional(), attachmentUrl: z.string().url().optional().or(z.literal("")),
//   recurringFrequency: z.enum(["DAILY", "WEEKLY", "MONTHLY", "YEARLY"]).optional().or(z.literal("")) });
// /** Kreye yon depans; li ka tann apwobasyon si li depase limit la. */
// export async function createExpenseAction(input: unknown) {
//   return safe(async () => {
//     const context = await getRequestContext("expenses:create"); const data = expenseSchema.parse(input);
//     const branchId = context.member.branchId ?? (data.branchId || context.branchId), date = data.date ? new Date(data.date + "T12:00:00Z") : new Date();
//     const expenseValue = await db.$transaction(async tx => {
//       const expense = await createExpense(tx, { businessId: context.businessId, branchId, category: data.category, amount: data.amount, financialAccountId: data.financialAccountId, description: data.description || undefined, date, userId: context.userId, canApprove: context.perms.has("expenses:approve"), attachmentUrl: data.attachmentUrl || undefined });
//       if (data.recurringFrequency) { const { nextDate } = await import("@/lib/finance"); await tx.recurringExpense.create({ data: { businessId: context.businessId, branchId, category: data.category, amount: data.amount, financialAccountId: data.financialAccountId, description: data.description || undefined, frequency: data.recurringFrequency, nextRunAt: nextDate(date, data.recurringFrequency), createdBy: context.userId } }); }
//       await audit(tx, context, "EXPENSE_CREATE", "Expense", expense.id, { number: expense.number, status: expense.status }); return expense;
//     }, { timeout: 20000 });
//     await emitEvent(context.businessId, "expense.created", { id: expenseValue.id, number: expenseValue.number, amount: expenseValue.amount.toString(), currency: expenseValue.currency, status: expenseValue.status });
//     refreshPages("/dashboard/expenses"); return { number: expenseValue.number, status: expenseValue.status };
//   });
// }
// /** Apwouve oswa rejte yon depans ki an atant. */
// export async function decideExpenseAction(id: string, approve: boolean) {
//   return safe(async () => { const context = await getRequestContext("expenses:approve");
//     await db.$transaction(async tx => { await decideExpense(tx, { expenseId: id, businessId: context.businessId, userId: context.userId, approve }); await audit(tx, context, approve ? "EXPENSE_APPROVED" : "EXPENSE_REJECTED", "Expense", id); }); refreshPages("/dashboard/expenses"); });
// }
// /** Anile yon depans ak yon antre envès nan jounal la. */
// export async function reverseExpenseAction(id: string, reason: string) {
//   return safe(async () => { const context = await getRequestContext("expenses:cancel");
//     await db.$transaction(async tx => { await reverseExpense(tx, { expenseId: id, businessId: context.businessId, userId: context.userId, reason: reason || "n/a" }); await audit(tx, context, "EXPENSE_REVERSED", "Expense", id, undefined, reason); }); refreshPages("/dashboard/expenses"); });
// }
// /** Aktive oswa poze yon depans ki repete (chak mwa, elatriye). */
// export async function toggleRecurring(id: string) {
//   return safe(async () => { const context = await getRequestContext("expenses:update"); const recurringExpense = await db.recurringExpense.findFirstOrThrow({ where: { id, businessId: context.businessId } }); await db.recurringExpense.update({ where: { id }, data: { active: !recurringExpense.active } }); refreshPages("/dashboard/expenses"); });
// }
// /** Jenere touswit depans repetitif ki rive nan dat yo. */
// export async function runRecurringNow() {
//   return safe(async () => { const context = await getRequestContext("expenses:create"); const createdCount = await db.$transaction(tx => runRecurring(tx, context.businessId), { timeout: 60000 }); refreshPages("/dashboard/expenses"); return createdCount; });
// }
// /** Defini montan kote yon depans kòmanse bezwen apwobasyon. */
// export async function setApprovalThreshold(value: number) {
//   return safe(async () => { const context = await getRequestContext("business:update"); const threshold = z.number().min(0).parse(value);
//     await db.businessSetting.upsert({ where: { businessId_key: { businessId: context.businessId, key: "expense_approval_threshold" } }, update: { value: threshold }, create: { businessId: context.businessId, key: "expense_approval_threshold", value: threshold } }); refreshPages("/dashboard/expenses"); });
// }

// // ───── Debts ─────
// export async function debtsData() {
//   const context = await getRequestContext("debts:read");
//   await db.$transaction(tx => refreshOverdue(tx, context.businessId));
//   const [rows, currencies] = await Promise.all([db.debt.findMany({ where: { businessId: context.businessId }, orderBy: { createdAt: "desc" }, take: 300 }), db.currency.findMany({ where: { businessId: context.businessId } })]);
//   return { accounts: await activeAccountsOf(context), currencies: currencies.map(currency => currency.code), primary: context.business.primaryCurrency, flags: { create: context.perms.has("debts:create"), pay: context.perms.has("debts:update"), cancel: context.perms.has("debts:cancel") },
//     rows: rows.map(debt => ({ id: debt.id, kind: debt.kind, party: debt.partyName, amount: Number(debt.amount), paid: Number(debt.paid), currency: debt.currency, due: day(debt.dueDate), status: debt.status })) };
// }
// /** Kreye yon dèt (sa nou dwe oswa sa yo dwe nou) ak antre kontab li. */
// export async function createDebtAction(input: unknown) {
//   return safe(async () => { const context = await getRequestContext("debts:create");
//     const data = z.object({ kind: z.enum(["PAYABLE", "RECEIVABLE"]), partyName: z.string().min(2), amount: z.coerce.number().positive(), currency: z.string().length(3), dueDate: z.string().optional(), financialAccountId: z.string().optional() }).parse(input);
//     await assertMemberCashAccounts(db, context, [data.financialAccountId]);
//     await db.$transaction(async tx => { const debt = await createDebt(tx, { businessId: context.businessId, kind: data.kind, partyName: data.partyName, amount: data.amount, currency: data.currency, dueDate: data.dueDate ? new Date(data.dueDate) : undefined, financialAccountId: data.financialAccountId || undefined, userId: context.userId }); await audit(tx, context, "DEBT_CREATE", "Debt", debt.id, data); }, { timeout: 20000 }); refreshPages("/dashboard/debts"); });
// }
// /** Anrejistre yon peman (pasyèl oswa total) sou yon dèt. */
// export async function payDebtAction(input: unknown) {
//   return safe(async () => { const context = await getRequestContext("debts:update");
//     const data = z.object({ debtId: z.string(), amount: z.coerce.number().positive(), financialAccountId: z.string() }).parse(input);
//     await assertMemberCashAccounts(db, context, [data.financialAccountId]);
//     await db.$transaction(async tx => { await payDebt(tx, { ...data, businessId: context.businessId, userId: context.userId }); await audit(tx, context, "DEBT_PAYMENT", "Debt", data.debtId, data); }, { timeout: 20000 }); refreshPages("/dashboard/debts"); });
// }
// /** Anile yon dèt ak yon antre envès. */
// export async function cancelDebtAction(id: string, reason: string) {
//   return safe(async () => { const context = await getRequestContext("debts:cancel");
//     await db.$transaction(async tx => { await cancelDebt(tx, { debtId: id, businessId: context.businessId, userId: context.userId, reason: reason || "n/a" }); await audit(tx, context, "DEBT_CANCEL", "Debt", id, undefined, reason); }); refreshPages("/dashboard/debts"); });
// }

// // ───── Transfers & treasury ─────
// export async function transfersData() {
//   const context = await getRequestContext("transfers:read");
//   const [accounts, balances, rows] = await Promise.all([activeAccountsOf(context), faBalances(db, context.businessId), db.fundTransfer.findMany({ where: { businessId: context.businessId }, orderBy: { date: "desc" }, take: 100 })]);
//   const accountNameById = new Map(accounts.map(account => [account.id, account.name]));
//   return { canCreate: context.perms.has("transfers:create"), accounts: accounts.map(account => ({ ...account, balance: balances.get(account.id) ?? 0 })),
//     rows: rows.map(transfer => ({ id: transfer.id, date: day(transfer.date), source: accountNameById.get(transfer.sourceAccountId) ?? "", dest: accountNameById.get(transfer.destAccountId) ?? "", amount: Number(transfer.amount), fee: Number(transfer.fee), currency: transfer.currency, reference: transfer.reference ?? "", description: transfer.description ?? "" })) };
// }
// /** Transfere lajan ant de kont finansye (ak frè si genyen). */
// export async function createTransferAction(input: unknown) {
//   return safe(async () => { const context = await getRequestContext("transfers:create");
//     const data = z.object({ sourceId: z.string(), destId: z.string(), amount: z.coerce.number().positive(), fee: z.coerce.number().min(0).default(0), type: z.string().optional(), description: z.string().optional() }).parse(input);
//     await assertMemberCashAccounts(db, context, [data.sourceId, data.destId]);
//     await db.$transaction(async tx => { const transfer = await createTransfer(tx, { businessId: context.businessId, ...data, userId: context.userId }); await audit(tx, context, "TRANSFER", "FundTransfer", transfer.id, data); }, { timeout: 20000 }); refreshPages("/dashboard/transfers"); });
// }

// // ───── Fixed assets ─────
// export async function assetsData() {
//   const context = await getRequestContext("assets:read");
//   const rows = await db.asset.findMany({ where: { businessId: context.businessId }, include: { depreciations: true }, orderBy: { acquiredAt: "desc" } });
//   return { primary: context.business.primaryCurrency, accounts: (await activeAccountsOf(context)).filter(account => account.currency === context.business.primaryCurrency), flags: { create: context.perms.has("assets:create"), run: context.perms.has("assets:update") },
//     rows: rows.map(asset => ({ id: asset.id, name: asset.name, cost: Number(asset.cost), acquired: day(asset.acquiredAt), life: asset.usefulLifeMonths, residual: Number(asset.residualValue), method: asset.method, bookValue: Number(asset.bookValue), booked: asset.depreciations.length })) };
// }
// /** Anrejistre yon byen (immobilisation) ak metòd amòtisman li. */
// export async function createAssetAction(input: unknown) {
//   return safe(async () => { const context = await getRequestContext("assets:create");
//     const data = z.object({ name: z.string().min(2), cost: z.coerce.number().positive(), acquiredAt: z.string(), lifeMonths: z.coerce.number().int().positive(), residual: z.coerce.number().min(0).default(0), method: z.enum(["STRAIGHT_LINE", "DECLINING_BALANCE"]), financialAccountId: z.string() }).parse(input);
//     await assertMemberCashAccounts(db, context, [data.financialAccountId]);
//     await db.$transaction(async tx => { const asset = await createAsset(tx, { businessId: context.businessId, ...data, acquiredAt: new Date(data.acquiredAt + "T12:00:00Z"), userId: context.userId }); await audit(tx, context, "ASSET_CREATE", "Asset", asset.id, data); }, { timeout: 20000 }); refreshPages("/dashboard/assets"); });
// }
// /** Kalkile epi anrejistre amòtisman tout byen yo jiska jodi a. */
// export async function runDepreciationAction() {
//   return safe(async () => { const context = await getRequestContext("assets:update");
//     const postedCountValue = await db.$transaction(async tx => { const postedCount = await runDepreciation(tx, { businessId: context.businessId, upTo: new Date(), userId: context.userId }); await audit(tx, context, "DEPRECIATION_RUN", "Asset", context.businessId, { assets: postedCount }); return postedCount; }, { timeout: 60000 }); refreshPages("/dashboard/assets"); return postedCountValue; });
// }
