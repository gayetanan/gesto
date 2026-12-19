"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getRequestContext } from "@/lib/context";
import { safe } from "@/lib/safe";
import { audit } from "@/lib/audit";
import { faBalances } from "@/lib/ledger";
import { getPolicy, dryRun, requestApproval } from "@/lib/approvals";
import { needsApproval, APPROVAL_TYPES } from "@/lib/approvalpolicy";

import { ledgerRows } from "@/lib/reports";
import { createAccount, updateAccount, deleteAccount, createFinancialAccount, recordCapital, manualEntry, reverseChecked, createPeriod, PROTECTED_CODES, isCashLedger, isUnderCashRoot, effectiveBranchOf, rollUpBalances } from "@/lib/accountingadmin";
import { assertMemberCashAccounts } from "@/lib/cashaccess";

const day = (date: Date) => date.toISOString().slice(0, 10), refreshPages = () => revalidatePath("/dashboard/accounting");
/** Chaje tout done paj kontablite a: plan kont, kont finansye ak balans yo, peryòd, dènye antre ak deviz. */
export async function accountingData() {
  const context = await getRequestContext("accounting:read"), businessId = context.businessId;
  const [chartAccount, financialAccounts, rows, balances, periods, entries, revs, currencyValue, branches] = await Promise.all([db.chartOfAccount.findMany({ where: { businessId: businessId }, orderBy: { code: "asc" } }), db.financialAccount.findMany({ where: { businessId: businessId }, orderBy: { name: "asc" } }),
  ledgerRows(db, { businessId: businessId, mode: "HOME" }), faBalances(db, businessId), db.financialPeriod.findMany({ where: { businessId: businessId }, orderBy: { startDate: "desc" } }),
  db.journalEntry.findMany({ where: { businessId: businessId }, orderBy: [{ date: "desc" }, { createdAt: "desc" }], take: 100, include: { lines: { include: { account: true } } } }),
  db.journalEntry.findMany({ where: { businessId: businessId, reversalOfId: { not: null } }, select: { reversalOfId: true } }), db.currency.findMany({ where: { businessId: businessId } }), db.branch.findMany({ where: { businessId: businessId }, orderBy: { name: "asc" } })]);
  const net = new Map<string, number>(); for (const row of rows) net.set(row.accountId, (net.get(row.accountId) ?? 0) + row.debit - row.credit);
  const rolled = rollUpBalances(chartAccount, net); // gwoup yo montre total pitit yo
  const depthOf = (accounts: typeof chartAccount, id: string) => { let depth = 0; for (let parentId = accounts.find(account => account.id === id)?.parentId; parentId && depth < 20; depth++) parentId = accounts.find(account => account.id === parentId)?.parentId; return depth; };
  const credit = (type: string) => type === "LIABILITY" || type === "EQUITY" || type === "REVENUE", financialAccountNameById = new Map(financialAccounts.map(financialAccount => [financialAccount.id, financialAccount.name])), reversed = new Set(revs.map(entry => entry.reversalOfId));
  return {
    primary: context.business.primaryCurrency, currencies: currencyValue.map(currency => currency.code),
    flags: { create: context.perms.has("accounting:create"), update: context.perms.has("accounting:update"), delete: context.perms.has("accounting:delete"), cancel: context.perms.has("accounting:cancel"), approve: context.perms.has("accounting:approve") },
    coa: chartAccount.map(account => ({
      cash: isCashLedger(chartAccount, account.id), cashTree: isUnderCashRoot(chartAccount, account.id), group: account.isGroup, depth: depthOf(chartAccount, account.id), branchId: account.branchId ?? "", effectiveBranchId: effectiveBranchOf(chartAccount, account.id) ?? "", id: account.id, code: account.code, name: account.name, type: account.type, parentId: account.parentId ?? "",
      balance: (credit(account.type) ? -1 : 1) * (rolled.get(account.id) ?? 0), used: net.has(account.id), system: PROTECTED_CODES.has(account.code)
    })),
    branches: branches.map(branch => ({ id: branch.id, name: branch.name })),
    fas: financialAccounts.map(financialAccount => ({ id: financialAccount.id, name: financialAccount.name, currency: financialAccount.currency, chartAccountId: financialAccount.chartAccountId, branchId: financialAccount.branchId ?? "", active: financialAccount.active, balance: balances.get(financialAccount.id) ?? 0 })),
    periods: periods.map(period => ({ id: period.id, name: period.name, start: day(period.startDate), end: day(period.endDate), closed: period.closed })),
    entries: entries.map(entry => ({
      id: entry.id, number: entry.number, date: day(entry.date), description: entry.description, source: entry.source ?? "", reversed: reversed.has(entry.id), isReversal: !!entry.reversalOfId,
      lines: entry.lines.map(line => ({ account: `${line.account.code} ${line.account.name}`, fa: line.financialAccountId ? financialAccountNameById.get(line.financialAccountId) ?? "" : "", debit: Number(line.debit), credit: Number(line.credit), currency: line.currency }))
    }))
  };
}

const AccountType = z.enum(["ASSET", "LIABILITY", "EQUITY", "REVENUE", "EXPENSE"]);
const AccountShape = z.object({
  code: z.string().regex(/^[1-9][0-9]{3}$/, "Code must be a 4-digit number starting with 1-9"), name: z.string().min(2),
  type: AccountType, parentId: z.string().optional(),
  isGroup: z.preprocess(value => value === true || value === "on" || value === "true", z.boolean()).default(false),
  branchId: z.string().optional()
});

type AccountInput = z.infer<typeof AccountShape>;

/** Kreye yon nouvo kont nan plan kontab la (kòd, non, tip, kont paran). */
export async function createAccountAction(input: AccountInput) {
  return safe(async () => {
    const context = await getRequestContext("accounting:create"), data = AccountShape.parse(input);
    await db.$transaction(async tx => { const account = await createAccount(tx, { businessId: context.businessId, ...data, parentId: data.parentId || undefined }); await audit(tx, context, "COA_CREATE", "ChartOfAccount", account.id, data); }); refreshPages();
  });
}
/** Modifye non oswa kont paran yon kont nan plan kontab la. */
export async function updateAccountAction(input: unknown) {
  return safe(async () => {
    const context = await getRequestContext("accounting:update"), data = z.object({ id: z.string(), name: z.string().min(2), parentId: z.string().optional(), isGroup: z.boolean().optional(), branchId: z.string().optional() }).parse(input);
    await db.$transaction(async tx => { await updateAccount(tx, { businessId: context.businessId, ...data, parentId: data.parentId || undefined }); await audit(tx, context, "COA_UPDATE", "ChartOfAccount", data.id, data); }); refreshPages();
  });
}
/** Efase yon kont kontab si li pa itilize (pa gen antre, pa gen pitit). */
export async function deleteAccountAction(id: string) {
  return safe(async () => { const context = await getRequestContext("accounting:delete"); await db.$transaction(async tx => { await deleteAccount(tx, { id, businessId: context.businessId }); await audit(tx, context, "COA_DELETE", "ChartOfAccount", id); }); refreshPages(); });
}
/** Kreye yon kont finansye (kès, bank, mobil) ki lye ak yon kont kontab ak yon deviz. */
export async function createFinancialAccountAction(input: unknown) {
  return safe(async () => {
    const context = await getRequestContext("accounting:create"), data = z.object({ name: z.string().min(2), currency: z.string().length(3), chartAccountId: z.string(), branchId: z.string().optional() }).parse(input);
    await db.$transaction(async tx => { const financialAccount = await createFinancialAccount(tx, { businessId: context.businessId, ...data }); await audit(tx, context, "FA_CREATE", "FinancialAccount", financialAccount.id, data); }); refreshPages();
  });
}
/** Aktive oswa dezaktive yon kont finansye. */
export async function toggleFinancialAccount(id: string) {
  return safe(async () => {
    const context = await getRequestContext("accounting:update"), financialAccount = await db.financialAccount.findFirstOrThrow({ where: { id, businessId: context.businessId } });
    await db.$transaction(async tx => { await tx.financialAccount.update({ where: { id }, data: { active: !financialAccount.active } }); await audit(tx, context, financialAccount.active ? "FA_DEACTIVATE" : "FA_ACTIVATE", "FinancialAccount", id); }); refreshPages();
  });
}
/** Anrejistre kapital inisyal antrepriz la (lajan mèt yo mete) nan youn oswa plizyè kont. */
export async function recordCapitalAction(input: unknown) {
  return safe(async () => {
    const context = await getRequestContext("accounting:create"),
      data = z.object({ date: z.string(), description: z.string().optional(), lines: z.array(z.object({ financialAccountId: z.string(), amount: z.coerce.number().positive() })).min(1), debts: z.array(z.object({ party: z.string().min(2), amount: z.coerce.number().positive(), currency: z.string().length(3), dueDate: z.string().optional() })).default([]) }).parse(input);
    await assertMemberCashAccounts(db, context, data.lines.map(line => line.financialAccountId));
    const capitalEntryValue = await db.$transaction(async tx => { const capitalEntry = await recordCapital(tx, { businessId: context.businessId, userId: context.userId, date: new Date(data.date + "T12:00:00Z"), description: data.description, lines: data.lines, debts: data.debts.map(debt => ({ ...debt, dueDate: debt.dueDate ? new Date(debt.dueDate) : undefined })) }); await audit(tx, context, "CAPITAL", "JournalEntry", capitalEntry.id, data); return capitalEntry; }, { timeout: 30000 });
    refreshPages(); revalidatePath("/dashboard", "layout"); return { number: capitalEntryValue.number };
  });
}
/** Anrejistre yon antre jounal manyèl ki balanse (debi = kredi); ka bezwen apwobasyon dapre politik la. */
export async function manualEntryAction(input: unknown) {
  return safe(async () => {
    const context = await getRequestContext("accounting:create"),
      data = z.object({ date: z.string(), description: z.string().min(3), lines: z.array(z.object({ accountId: z.string().optional(), financialAccountId: z.string().optional(), debit: z.coerce.number().min(0).default(0), credit: z.coerce.number().min(0).default(0), currency: z.string().optional() })).min(2) }).parse(input);
    await assertMemberCashAccounts(db, context, data.lines.map(line => line.financialAccountId));
    const payload = { date: data.date + "T12:00:00Z", description: data.description, lines: data.lines }, run = (tx: Parameters<typeof manualEntry>[0]) => manualEntry(tx, { ...payload, date: new Date(payload.date), businessId: context.businessId, userId: context.userId });
    const policy = await getPolicy(db, context.businessId), total = data.lines.reduce((total, line) => total + line.debit, 0);
    if (needsApproval("JOURNAL_MANUAL", policy, total, context.perms.has(APPROVAL_TYPES.JOURNAL_MANUAL.perm))) {
      await dryRun(db, run); // balanced, accounts valid, period open
      const approvalRequest = await db.$transaction(tx => requestApproval(tx, { businessId: context.businessId, type: "JOURNAL_MANUAL", entityId: "-", payload, requestedBy: context.userId, summary: `Manual entry ${data.date}: ${data.description} (${data.lines.length} lines, debits ${total.toFixed(2)})`, amount: total }));
      refreshPages(); revalidatePath("/dashboard/approvals"); return { pending: true as const, approvalId: approvalRequest.id, number: "" };
    }
    const journalEntryValue = await db.$transaction(async tx => { const journalEntry = await run(tx); await audit(tx, context, "JOURNAL_MANUAL", "JournalEntry", journalEntry.id, data); return journalEntry; }, { timeout: 30000 });
    refreshPages(); return { number: journalEntryValue.number };
  });
}
/** Anile yon antre jounal ak yon antre envès (reversal); rezon obligatwa, ka bezwen apwobasyon. */
export async function reverseEntryAction(id: string, reason: string) {
  return safe(async () => {
    const context = await getRequestContext("accounting:cancel"); if (reason.trim().length < 3) throw new Error("Reason required");
    const policy = await getPolicy(db, context.businessId);
    if (needsApproval("JOURNAL_REVERSE", policy, 0, context.perms.has(APPROVAL_TYPES.JOURNAL_REVERSE.perm))) {
      const journalEntry = await db.journalEntry.findFirstOrThrow({ where: { id, businessId: context.businessId } }); await dryRun(db, tx => reverseChecked(tx, { id, businessId: context.businessId, userId: context.userId, reason }));
      const approvalRequest = await db.$transaction(tx => requestApproval(tx, { businessId: context.businessId, branchId: journalEntry.branchId, type: "JOURNAL_REVERSE", entityId: id, payload: { id, reason }, requestedBy: context.userId, reason, summary: `Reverse ${journalEntry.number}: ${journalEntry.description}` }));
      refreshPages(); revalidatePath("/dashboard/approvals"); return { pending: true as const, approvalId: approvalRequest.id };
    }
    await db.$transaction(async tx => { const reversal = await reverseChecked(tx, { id, businessId: context.businessId, userId: context.userId, reason }); await audit(tx, context, "JOURNAL_REVERSE", "JournalEntry", id, { reversal: reversal.number }, reason); }); refreshPages();
  });
}
/** Kreye yon peryòd finansye (dat kòmansman/fen). */
export async function createPeriodAction(input: unknown) {
  return safe(async () => {
    const context = await getRequestContext("accounting:approve"), data = z.object({ name: z.string().min(2), start: z.string(), end: z.string() }).parse(input);
    await db.$transaction(async tx => { const period = await createPeriod(tx, { businessId: context.businessId, name: data.name, start: new Date(data.start + "T00:00:00Z"), end: new Date(data.end + "T23:59:59Z") }); await audit(tx, context, "PERIOD_CREATE", "FinancialPeriod", period.id, data); }); refreshPages();
  });
}
/** Fèmen oswa relouvri yon peryòd finansye; peryòd fèmen bloke nouvo antre ladan l. */
export async function setPeriodClosedAction(id: string, closed: boolean) {
  return safe(async () => {
    const context = await getRequestContext("accounting:approve"); await db.financialPeriod.findFirstOrThrow({ where: { id, businessId: context.businessId } });
    await db.$transaction(async tx => { await tx.financialPeriod.update({ where: { id }, data: { closed } }); await audit(tx, context, closed ? "PERIOD_CLOSE" : "PERIOD_REOPEN", "FinancialPeriod", id); }); refreshPages();
  });
}
