// import { postEntry, reverseEntry } from "./accounting";
// import { toDecimal, formatNumber, acctByCode, ensureAccount, rateFor, journalLine, type Tx, type NumericInput } from "./ledger";
// import { notify } from "./notify";
// import { assertCashAccountBranch } from "./cashaccess";

// // ───────── Expenses ─────────
// export async function createExpense(tx: Tx, input: { businessId: string; branchId?: string; category: string; amount: number; financialAccountId: string; description?: string; date?: Date; userId: string; canApprove: boolean; attachmentUrl?: string; recurring?: string }) {
//   const financialAccount = await tx.financialAccount.findFirstOrThrow({ where: { id: input.financialAccountId, businessId: input.businessId, active: true } });
//   assertCashAccountBranch(financialAccount, input.branchId);
//   const rate = await rateFor(tx, input.businessId, financialAccount.currency);
//   const businessSetting = await tx.businessSetting.findUnique({ where: { businessId_key: { businessId: input.businessId, key: "expense_approval_threshold" } } });
//   const needs = !input.canApprove && businessSetting != null && Number(businessSetting.value) > 0 && toDecimal(input.amount).mul(rate).gte(Number(businessSetting.value));
//   const count = await tx.expense.count({ where: { businessId: input.businessId } });
//   const expense = await tx.expense.create({ data: { businessId: input.businessId, branchId: input.branchId, number: formatNumber("EXP", count + 1), category: input.category, amount: input.amount, currency: financialAccount.currency, financialAccountId: financialAccount.id,
//     description: input.description, date: input.date ?? new Date(), createdBy: input.userId, recurring: input.recurring, status: needs ? "PENDING_APPROVAL" : "POSTED" } });
//   if (input.attachmentUrl) await tx.attachment.create({ data: { businessId: input.businessId, entity: "Expense", entityId: expense.id, url: input.attachmentUrl, name: expense.number } });
//   if (needs) {
//     await tx.approval.create({ data: { businessId: input.businessId, branchId: input.branchId ?? null, type: "EXPENSE", entity: "Expense", entityId: expense.id, requestedBy: input.userId, summary: `${expense.number} · ${input.category}${input.description ? " · " + input.description : ""}`.slice(0, 300), amount: input.amount, currency: financialAccount.currency } });
//     await notify(tx, { businessId: input.businessId, type: "PENDING_APPROVAL", message: `${expense.number} (${input.amount} ${financialAccount.currency}) waiting for approval` });
//   } else await postExpense(tx, expense.id, input.userId);
//   return expense;
// }
// /** Anrejistre depans lan nan jounal la (Dr depans / Cr kont finansye). */
// async function postExpense(tx: Tx, id: string, userId: string) {
//   const expense = await tx.expense.findUniqueOrThrow({ where: { id } }), financialAccount = await tx.financialAccount.findUniqueOrThrow({ where: { id: expense.financialAccountId } });
//   const rate = await rateFor(tx, expense.businessId, expense.currency);
//   const journalEntry = await postEntry(tx, { businessId: expense.businessId, branchId: expense.branchId ?? undefined, date: expense.date, description: `Expense ${expense.number}: ${expense.category}`, source: "EXPENSE", sourceId: expense.id, createdBy: userId,
//     lines: [journalLine(await acctByCode(tx, expense.businessId, "5100"), "debit", expense.amount, expense.currency, rate), journalLine(financialAccount.chartAccountId, "credit", expense.amount, expense.currency, rate, financialAccount.id)] });
//   await tx.expense.update({ where: { id }, data: { journalEntryId: journalEntry.id } });
// }
// /** Apwouve (epi anrejistre) oswa rejte yon depans ki an atant. */
// export async function decideExpense(tx: Tx, input: { expenseId: string; businessId: string; userId: string; approve: boolean }) {
//   const expense = await tx.expense.findFirstOrThrow({ where: { id: input.expenseId, businessId: input.businessId } });
//   if (expense.status !== "PENDING_APPROVAL") throw new Error("Expense is not pending approval");
//   if (input.approve) await postExpense(tx, expense.id, input.userId);
//   await tx.expense.update({ where: { id: expense.id }, data: { status: input.approve ? "POSTED" : "REJECTED" } });
//   await tx.approval.updateMany({ where: { entity: "Expense", entityId: expense.id, status: "PENDING" }, data: { status: input.approve ? "APPROVED" : "REJECTED", decidedBy: input.userId } });
// }
// /** Anile yon depans ki anrejistre ak yon antre envès. */
// export async function reverseExpense(tx: Tx, input: { expenseId: string; businessId: string; userId: string; reason: string }) {
//   const expense = await tx.expense.findFirstOrThrow({ where: { id: input.expenseId, businessId: input.businessId } });
//   if (expense.status !== "POSTED" || !expense.journalEntryId) throw new Error("Only posted expenses can be reversed");
//   await reverseEntry(tx, expense.journalEntryId, input.userId, input.reason);
//   await tx.expense.update({ where: { id: expense.id }, data: { status: "REVERSED" } });
// }
// /** Kalkile pwochen dat yon depans repetitif dapre frekans lan. */
// export function nextDate(date: Date, frequency: string) {
//   const next = new Date(date);
//   if (frequency === "DAILY") next.setUTCDate(next.getUTCDate() + 1); else if (frequency === "WEEKLY") next.setUTCDate(next.getUTCDate() + 7);
//   else if (frequency === "MONTHLY") next.setUTCMonth(next.getUTCMonth() + 1); else if (frequency === "YEARLY") next.setUTCFullYear(next.getUTCFullYear() + 1); else throw new Error("Bad frequency");
//   return next;
// }
// /** Creates every due recurring expense (catches up missed periods, max 366 per template). */
// export async function runRecurring(tx: Tx, businessId: string, now = new Date()) {
//   let created = 0;
//   for (const recurring of await tx.recurringExpense.findMany({ where: { businessId, active: true, nextRunAt: { lte: now } } })) {
//     let next = recurring.nextRunAt, guard = 0;
//     while (next <= now && guard++ < 366) {
//       await createExpense(tx, { businessId, branchId: recurring.branchId ?? undefined, category: recurring.category, amount: Number(recurring.amount), financialAccountId: recurring.financialAccountId, description: recurring.description ?? undefined, date: next, userId: recurring.createdBy, canApprove: true, recurring: recurring.frequency });
//       next = nextDate(next, recurring.frequency); created++;
//     }
//     await tx.recurringExpense.update({ where: { id: recurring.id }, data: { nextRunAt: next } });
//   }
//   return created;
// }

// // ───────── Debts (Accounts Payable / Receivable) ─────────
// export async function createDebt(tx: Tx, input: { businessId: string; kind: "PAYABLE" | "RECEIVABLE"; partyName: string; supplierId?: string; customerId?: string; amount: number; currency: string; dueDate?: Date; financialAccountId?: string; userId: string }) {
//   await tx.currency.findFirstOrThrow({ where: { businessId: input.businessId, code: input.currency } });
//   const debt = await tx.debt.create({ data: { businessId: input.businessId, kind: input.kind, partyName: input.partyName, supplierId: input.supplierId, customerId: input.customerId, amount: input.amount, currency: input.currency, dueDate: input.dueDate } });
//   if (input.financialAccountId) { // optional journal: loan received (payable) / money lent (receivable). Without it, the debt is a pre-booked record (opening balance).
//     const financialAccount = await tx.financialAccount.findFirstOrThrow({ where: { id: input.financialAccountId, businessId: input.businessId } });
//     if (financialAccount.currency !== input.currency) throw new Error("CURRENCY_MISMATCH");
//     const rate = await rateFor(tx, input.businessId, input.currency);
//     const payable = input.kind === "PAYABLE";
//     await postEntry(tx, { businessId: input.businessId, description: `Debt ${input.partyName}`, source: "DEBT_CREATE", sourceId: debt.id, createdBy: input.userId, lines: payable
//       ? [journalLine(financialAccount.chartAccountId, "debit", input.amount, input.currency, rate, financialAccount.id), journalLine(await acctByCode(tx, input.businessId, "2000"), "credit", input.amount, input.currency, rate)]
//       : [journalLine(await acctByCode(tx, input.businessId, "1100"), "debit", input.amount, input.currency, rate), journalLine(financialAccount.chartAccountId, "credit", input.amount, input.currency, rate, financialAccount.id)] });
//   }
//   return debt;
// }
// /** Peye yon dèt (pasyèl/total) epi mete estati li ajou. */
// export async function payDebt(tx: Tx, input: { debtId: string; businessId: string; amount: number; financialAccountId: string; userId: string }) {
//   const debt = await tx.debt.findFirstOrThrow({ where: { id: input.debtId, businessId: input.businessId } });
//   if (["PAID", "CANCELLED"].includes(debt.status)) throw new Error("Debt is " + debt.status);
//   if (toDecimal(input.amount).gt(debt.amount.sub(debt.paid))) throw new Error("Payment exceeds remaining balance");
//   const financialAccount = await tx.financialAccount.findFirstOrThrow({ where: { id: input.financialAccountId, businessId: input.businessId } });
//   if (financialAccount.currency !== debt.currency) throw new Error("CURRENCY_MISMATCH: use a " + debt.currency + " account");
//   const rate = await rateFor(tx, input.businessId, debt.currency), payable = debt.kind === "PAYABLE";
//   await postEntry(tx, { businessId: input.businessId, description: `${payable ? "Debt payment" : "Collection"} ${debt.partyName}`, source: "DEBT_PAYMENT", sourceId: debt.id, createdBy: input.userId, lines: payable
//     ? [journalLine(await acctByCode(tx, input.businessId, "2000"), "debit", input.amount, debt.currency, rate), journalLine(financialAccount.chartAccountId, "credit", input.amount, debt.currency, rate, financialAccount.id)]
//     : [journalLine(financialAccount.chartAccountId, "debit", input.amount, debt.currency, rate, financialAccount.id), journalLine(await acctByCode(tx, input.businessId, "1100"), "credit", input.amount, debt.currency, rate)] });
//   await tx.debtPayment.create({ data: { debtId: debt.id, amount: input.amount, financialAccountId: financialAccount.id, date: new Date(), createdBy: input.userId } });
//   const paid = debt.paid.add(input.amount);
//   await tx.debt.update({ where: { id: debt.id }, data: { paid, status: paid.gte(debt.amount) ? "PAID" : "PARTIALLY_PAID" } });
// }
// /** Anile yon dèt ki pa gen peman ankò. */
// export async function cancelDebt(tx: Tx, input: { debtId: string; businessId: string; userId: string; reason: string }) {
//   const debt = await tx.debt.findFirstOrThrow({ where: { id: input.debtId, businessId: input.businessId } });
//   if (debt.paid.gt(0) || debt.status === "CANCELLED") throw new Error("Cannot cancel a debt with payments");
//   const journalEntry = await tx.journalEntry.findFirst({ where: { businessId: input.businessId, source: "DEBT_CREATE", sourceId: debt.id } });
//   if (journalEntry) await reverseEntry(tx, journalEntry.id, input.userId, input.reason);
//   await tx.debt.update({ where: { id: debt.id }, data: { status: "CANCELLED" } });
// }
// /** Voye notifikasyon pou dèt ki depase dat echeyans yo. */
// export async function refreshOverdue(tx: Tx, businessId: string) {
//   const late = await tx.debt.findMany({ where: { businessId, status: { in: ["UNPAID", "PARTIALLY_PAID"] }, dueDate: { lt: new Date() } } });
//   for (const debt of late) await notify(tx, { businessId, type: "OVERDUE_DEBT", message: `Overdue: ${debt.partyName} – ${debt.amount.sub(debt.paid)} ${debt.currency}` });
//   if (late.length) await tx.debt.updateMany({ where: { id: { in: late.map(debt => debt.id) } }, data: { status: "OVERDUE" } });
//   return late.length;
// }

// // ───────── Fund transfers ─────────
// export async function createTransfer(tx: Tx, input: { businessId: string; sourceId: string; destId: string; amount: number; fee?: number; type?: string; reference?: string; description?: string; date?: Date; userId: string }) {
//   if (input.sourceId === input.destId) throw new Error("Source and destination must differ");
//   const [source, destination] = await Promise.all([tx.financialAccount.findFirstOrThrow({ where: { id: input.sourceId, businessId: input.businessId } }), tx.financialAccount.findFirstOrThrow({ where: { id: input.destId, businessId: input.businessId } })]);
//   if (source.currency !== destination.currency) throw new Error("CURRENCY_MISMATCH: transfers are same-currency (currency exchange comes later)");
//   const fee = input.fee ?? 0, rate = await rateFor(tx, input.businessId, source.currency);
//   const lines = [journalLine(destination.chartAccountId, "debit", input.amount, source.currency, rate, destination.id), journalLine(source.chartAccountId, "credit", toDecimal(input.amount).add(fee), source.currency, rate, source.id)];
//   if (fee > 0) lines.push(journalLine(await ensureAccount(tx, input.businessId, "5300", "Bank & Transfer Fees", "EXPENSE"), "debit", fee, source.currency, rate));
//   const journalEntry = await postEntry(tx, { businessId: input.businessId, date: input.date, description: `Transfer ${source.name} → ${destination.name}`, source: "TRANSFER", sourceId: source.id, createdBy: input.userId, lines });
//   return tx.fundTransfer.create({ data: { businessId: input.businessId, sourceAccountId: source.id, destAccountId: destination.id, amount: input.amount, fee, currency: source.currency, type: input.type, reference: input.reference ?? journalEntry.number, description: input.description, date: input.date ?? new Date(), createdBy: input.userId } });
// }

// // ───────── Fixed assets & depreciation ─────────
// export function monthsBetween(from: Date, to: Date) {
//   const months = (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + (to.getUTCMonth() - from.getUTCMonth()) - (to.getUTCDate() < from.getUTCDate() ? 1 : 0);
//   return Math.max(0, months);
// }
// /** Ajoute kèk mwa sou yon dat (UTC). */
// export function addMonths(date: Date, months: number) { const result = new Date(date); result.setUTCMonth(result.getUTCMonth() + months); return result; }
// /** Monthly amounts for months (doneMonths, dueMonths]. STRAIGHT_LINE or DECLINING_BALANCE (double-declining); never below residual value. */
// export function depreciationSchedule(input: { cost: number; residual: number; lifeMonths: number; method: string; doneMonths: number; dueMonths: number; bookValue: number }) {
//   const out: number[] = []; let bookValue = input.bookValue;
//   for (let doneMonths = input.doneMonths; doneMonths < Math.min(input.dueMonths, input.lifeMonths); doneMonths++) {
//     const raw = input.method === "DECLINING_BALANCE" ? bookValue * (2 / input.lifeMonths) : (input.cost - input.residual) / input.lifeMonths;
//     const amount = Math.round(Math.min(raw, bookValue - input.residual) * 100) / 100; if (amount <= 0) break;
//     out.push(amount); bookValue = Math.round((bookValue - amount) * 100) / 100;
//   }
//   return out;
// }
// /** Anrejistre yon byen: antre achte a (Dr byen / Cr kont finansye). */
// export async function createAsset(tx: Tx, input: { businessId: string; name: string; cost: number; acquiredAt: Date; lifeMonths: number; residual: number; method: string; financialAccountId: string; userId: string }) {
//   const [business, financialAccount] = await Promise.all([tx.business.findUniqueOrThrow({ where: { id: input.businessId } }), tx.financialAccount.findFirstOrThrow({ where: { id: input.financialAccountId, businessId: input.businessId } })]);
//   if (financialAccount.currency !== business.primaryCurrency) throw new Error("Assets are recorded in the primary currency: use a " + business.primaryCurrency + " account");
//   if (input.residual >= input.cost) throw new Error("Residual value must be below cost");
//   const asset = await tx.asset.create({ data: { businessId: input.businessId, name: input.name, cost: input.cost, acquiredAt: input.acquiredAt, usefulLifeMonths: input.lifeMonths, residualValue: input.residual, method: input.method, bookValue: input.cost } });
//   await postEntry(tx, { businessId: input.businessId, date: input.acquiredAt, description: `Asset acquisition: ${input.name}`, source: "ASSET", sourceId: asset.id, createdBy: input.userId,
//     lines: [journalLine(await ensureAccount(tx, input.businessId, "1500", "Fixed Assets", "ASSET"), "debit", input.cost, financialAccount.currency, 1), journalLine(financialAccount.chartAccountId, "credit", input.cost, financialAccount.currency, 1, financialAccount.id)] });
//   return asset;
// }
// /** Anrejistre amòtisman mwa ki poko fèt pou chak byen jiska yon dat. */
// export async function runDepreciation(tx: Tx, input: { businessId: string; upTo: Date; userId: string }) {
//   let count = 0;
//   for (const assets of await tx.asset.findMany({ where: { businessId: input.businessId }, include: { depreciations: true } })) {
//     const done = assets.depreciations.length, plan = depreciationSchedule({ cost: Number(assets.cost), residual: Number(assets.residualValue), lifeMonths: assets.usefulLifeMonths, method: assets.method, doneMonths: done, dueMonths: monthsBetween(assets.acquiredAt, input.upTo), bookValue: Number(assets.bookValue) });
//     if (!plan.length) continue;
//     const total = plan.reduce((total, item) => total + item, 0), business = (await tx.business.findUniqueOrThrow({ where: { id: input.businessId } })).primaryCurrency;
//     const journalEntry = await postEntry(tx, { businessId: input.businessId, date: input.upTo, description: `Depreciation ${assets.name} (${plan.length} mo)`, source: "DEPRECIATION", sourceId: assets.id, createdBy: input.userId, lines: [
//       journalLine(await ensureAccount(tx, input.businessId, "5200", "Depreciation Expense", "EXPENSE"), "debit", total.toFixed(2), business, 1),
//       journalLine(await ensureAccount(tx, input.businessId, "1590", "Accumulated Depreciation", "ASSET"), "credit", total.toFixed(2), business, 1)] });
//     for (let i = 0; i < plan.length; i++) await tx.assetDepreciation.create({ data: { assetId: assets.id, amount: plan[i], date: addMonths(assets.acquiredAt, done + i + 1), journalEntryId: journalEntry.id } });
//     await tx.asset.update({ where: { id: assets.id }, data: { bookValue: { decrement: total } } });
//     count++;
//   }
//   return count;
// }
