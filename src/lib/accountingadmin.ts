// import { postEntry, reverseEntry } from "./accounting";
// import { toDecimal, rateFor, journalLine, type Tx, type NumericInput } from "./ledger";
// /** Accounts the system posts to automatically – they can be renamed but never deleted. */
// export const PROTECTED_CODES = new Set(["1000", "1100", "1200", "1250", "1500", "1590", "2000", "2100", "2200", "3000", "4000", "4100", "4200", "5000", "5100", "5150", "5200", "5300", "5400", "5500"]);
// /** Detekte si chanje paran yon kont ta kreye yon sik. */
// export const hasCycle = (parents: Map<string, string | null>, id: string, newParent: string | null) => { for (let parentId = newParent, depth = 0; parentId && depth < 100; parentId = parents.get(parentId) ?? null, depth++) if (parentId === id) return true; return false; };
// /** Kont kontab rasin pou lajan fizik (kès, bank, MonCash…). */
// export const CASH_ROOT_CODE = "1000";
// /** Vrè si kont lan se 1000 oswa yon pitit (nenpòt nivo) 1000. Se sèl kont yon kont kès/bank ka lye ak yo. */
// export function isUnderCashRoot(accounts: { id: string; code: string; parentId: string | null }[], id: string, parentOverride?: Map<string, string | null>) {
//   const byId = new Map(accounts.map(account => [account.id, account]));
//   for (let currentId: string | null = id, depth = 0; currentId && depth < 100; depth++) {
//     const account = byId.get(currentId); if (!account) return false;
//     if (account.code === CASH_ROOT_CODE) return true;
//     currentId = parentOverride?.has(currentId) ? parentOverride.get(currentId) ?? null : account.parentId;
//   }
//   return false;
// }
// /** Kont "an kès" (lajan egzak): anba 1000 E se pa yon gwoup. Se sèl kont yon kont kès/bank ka lye ak yo. */
// export function isCashLedger(accounts: { id: string; code: string; parentId: string | null; isGroup: boolean }[], id: string) {
//   const account = accounts.find(candidate => candidate.id === id);
//   return !!account && !account.isGroup && isUnderCashRoot(accounts, id);
// }
// /** Balans chak kont + balans gwoup yo = total tout pitit yo (nenpòt nivo). */
// export function rollUpBalances(accounts: { id: string; parentId: string | null }[], own: Map<string, number>) {
//   const total = new Map(accounts.map(account => [account.id, own.get(account.id) ?? 0]));
//   for (const account of accounts) {
//     const amount = own.get(account.id) ?? 0; if (!amount) continue;
//     for (let parentId = account.parentId, depth = 0; parentId && depth < 100; depth++) {
//       total.set(parentId, (total.get(parentId) ?? 0) + amount);
//       parentId = accounts.find(candidate => candidate.id === parentId)?.parentId ?? null;
//     }
//   }
//   return total;
// }
// /** Kont paran an dwe yon gwoup oswa yon kont sistèm (1000, 1100…), menm tip ak pitit la. */
// async function assertParent(tx: Tx, businessId: string, parentId: string, type: AccType) {
//   const parent = await tx.chartOfAccount.findFirstOrThrow({ where: { id: parentId, businessId } });
//   if (parent.type !== type) throw new Error("Parent must have the same type");
//   if (!parent.isGroup && !PROTECTED_CODES.has(parent.code)) throw new Error("Parent must be a group account (or a system account)");
//   return parent;
// }
// /** Filyal efektif yon kont: pwòp filyal li, sinon filyal premye paran ki genyen youn, sinon null (tout filyal). */
// export function effectiveBranchOf(accounts: { id: string; parentId: string | null; branchId: string | null }[], id: string) {
//   for (let currentId: string | null = id, depth = 0; currentId && depth < 100; depth++) {
//     const account = accounts.find(candidate => candidate.id === currentId); if (!account) return null;
//     if (account.branchId) return account.branchId;
//     currentId = account.parentId;
//   }
//   return null;
// }
// /** Tout kont ki anba yon kont (pitit, pitit pitit…), li menm enkli. */
// export function subtreeOf(accounts: { id: string; parentId: string | null }[], rootId: string) {
//   const ids = new Set([rootId]);
//   for (let grew = true; grew;) { grew = false; for (const account of accounts) if (account.parentId && ids.has(account.parentId) && !ids.has(account.id)) { ids.add(account.id); grew = true; } }
//   return ids;
// }
// /** Filyal pou yon kont kès: si antrepriz la gen yon sèl filyal, toujou null (= filyal prensipal la, pa ka chanje). */
// async function branchChoice(tx: Tx, businessId: string, branchId?: string | null) {
//   if (await tx.branch.count({ where: { businessId } }) <= 1 || !branchId) return null;
//   await tx.branch.findFirstOrThrow({ where: { id: branchId, businessId } });
//   return branchId;
// }
// /** Verifye si de peryòd chevoche. */
// export const periodsOverlap = (first: { start: Date; end: Date }, second: { start: Date; end: Date }) => first.start <= second.end && second.start <= first.end;
// /** Kalkile diferans aktif − pasif (pou kapital inisyal). */
// export const equityPlug = (assets: number[], liabilities: number[]) => Math.round((assets.reduce((total, asset) => total + asset, 0) - liabilities.reduce((total, liability) => total + liability, 0)) * 100) / 100;
// type AccType = "ASSET" | "LIABILITY" | "EQUITY" | "REVENUE" | "EXPENSE";

// /** Kreye yon kont kontab apre validasyon kòd ak tip. */
// export async function createAccount(tx: Tx, input: { businessId: string; code: string; name: string; type: AccType; parentId?: string; isGroup?: boolean; branchId?: string | null }) {
//   if (!/^[A-Za-z0-9.\-]{2,12}$/.test(input.code)) throw new Error("Code: 2–12 letters, digits, '.' or '-'");
//   if (await tx.chartOfAccount.findUnique({ where: { businessId_code: { businessId: input.businessId, code: input.code } } })) throw new Error("Account code already exists");
//   if (input.parentId) await assertParent(tx, input.businessId, input.parentId, input.type);
//   const branchId = await branchChoice(tx, input.businessId, input.branchId);
//   if (branchId) { // Filyal sèlman pou kont/gwoup kès (anba 1000), e menm filyal ak gwoup paran an si li genyen youn.
//     const all = await tx.chartOfAccount.findMany({ where: { businessId: input.businessId }, select: { id: true, code: true, parentId: true, branchId: true } });
//     if (!input.parentId || !isUnderCashRoot(all, input.parentId)) throw new Error(`Only cash accounts under ${CASH_ROOT_CODE} can belong to a branch`);
//     const parentBranch = effectiveBranchOf(all, input.parentId);
//     if (parentBranch && parentBranch !== branchId) throw new Error("A sub-account must use the same branch as its group");
//   }
//   return tx.chartOfAccount.create({ data: { businessId: input.businessId, code: input.code, name: input.name, type: input.type, parentId: input.parentId ?? null, isGroup: input.isGroup ?? false, branchId } });
// }
// /** Modifye yon kont kontab (san kreye sik paran). */
// export async function updateAccount(tx: Tx, input: { id: string; businessId: string; name: string; parentId?: string; isGroup?: boolean; branchId?: string | null }) {
//   const chartOfAccount = await tx.chartOfAccount.findFirstOrThrow({ where: { id: input.id, businessId: input.businessId } });
//   if (input.parentId && input.parentId !== chartOfAccount.parentId) {
//     await assertParent(tx, input.businessId, input.parentId, chartOfAccount.type); const all = await tx.chartOfAccount.findMany({ where: { businessId: input.businessId } });
//     if (hasCycle(new Map(all.map(account => [account.id, account.parentId])), chartOfAccount.id, input.parentId)) throw new Error("Circular hierarchy");
//   }
//   // Chanje gwoup ↔ kont nòmal: gwoup = pa gen ekriti ni kont kès lye; kont nòmal = pa gen pitit (sof kont sistèm yo).
//   const isGroup = input.isGroup ?? chartOfAccount.isGroup;
//   if (isGroup && !chartOfAccount.isGroup) {
//     if (await tx.journalEntryLine.count({ where: { accountId: chartOfAccount.id } })) throw new Error("Account has journal lines: it cannot become a group");
//     if (await tx.financialAccount.count({ where: { chartAccountId: chartOfAccount.id } })) throw new Error("Cash/bank accounts are linked to this account: it cannot become a group");
//   }
//   if (!isGroup && chartOfAccount.isGroup && !PROTECTED_CODES.has(chartOfAccount.code) && await tx.chartOfAccount.count({ where: { parentId: chartOfAccount.id } })) throw new Error("Group has sub-accounts: move them first");
//   // Pa kite yon kont ki lye ak kès/bank (oswa ki gen pitit ki lye) soti anba 1000.
//   const linked = await tx.financialAccount.findMany({ where: { businessId: input.businessId }, select: { chartAccountId: true } });
//   if (linked.length) {
//     const all = await tx.chartOfAccount.findMany({ where: { businessId: input.businessId }, select: { id: true, code: true, parentId: true } }), override = new Map([[chartOfAccount.id, input.parentId ?? null]]);
//     if (linked.some(link => isUnderCashRoot(all, link.chartAccountId) && !isUnderCashRoot(all, link.chartAccountId, override))) throw new Error(`Cash/bank accounts are linked under this account: it must stay under ${CASH_ROOT_CODE}`);
//   }
//   // Filyal: undefined = pa chanje. Kont yo nan gwoup la eritye l, e kont kès ki lye avè yo swiv li.
//   const branchId = input.branchId === undefined ? chartOfAccount.branchId : await branchChoice(tx, input.businessId, input.branchId);
//   const all = await tx.chartOfAccount.findMany({ where: { businessId: input.businessId }, select: { id: true, code: true, parentId: true, branchId: true } });
//   const after = all.map(account => account.id === chartOfAccount.id ? { ...account, parentId: input.parentId ?? null, branchId } : account);
//   if (branchId) {
//     if (!input.parentId || !isUnderCashRoot(after, input.parentId)) throw new Error(`Only cash accounts under ${CASH_ROOT_CODE} can belong to a branch`);
//     const parentBranch = effectiveBranchOf(after, input.parentId);
//     if (parentBranch && parentBranch !== branchId) throw new Error("A sub-account must use the same branch as its group");
//   }
//   const subtree = subtreeOf(after, chartOfAccount.id);
//   if (branchId && after.some(account => subtree.has(account.id) && account.id !== chartOfAccount.id && account.branchId && account.branchId !== branchId)) throw new Error("A sub-account of this group belongs to another branch");
//   const cashAccounts = await tx.financialAccount.findMany({ where: { businessId: input.businessId, chartAccountId: { in: [...subtree] } }, select: { id: true, name: true, chartAccountId: true, branchId: true } });
//   for (const cashAccount of cashAccounts) {
//     const branch = effectiveBranchOf(after, cashAccount.chartAccountId);
//     if (branch && cashAccount.branchId && cashAccount.branchId !== branch) throw new Error(`Cash/bank account "${cashAccount.name}" belongs to another branch`);
//   }
//   const updated = await tx.chartOfAccount.update({ where: { id: chartOfAccount.id }, data: { name: input.name, parentId: input.parentId ?? null, isGroup, branchId } });
//   for (const cashAccount of cashAccounts) {
//     const branch = effectiveBranchOf(after, cashAccount.chartAccountId);
//     if (branch && cashAccount.branchId !== branch) await tx.financialAccount.update({ where: { id: cashAccount.id }, data: { branchId: branch } });
//   }
//   return updated;
// }
// /** Efase yon kont kontab si li pa sistèm, pa itilize, pa gen pitit. */
// export async function deleteAccount(tx: Tx, input: { id: string; businessId: string }) {
//   const chartOfAccount = await tx.chartOfAccount.findFirstOrThrow({ where: { id: input.id, businessId: input.businessId } });
//   if (PROTECTED_CODES.has(chartOfAccount.code)) throw new Error("System account: cannot be deleted");
//   if (await tx.journalEntryLine.count({ where: { accountId: chartOfAccount.id } })) throw new Error("Account has journal lines");
//   if (await tx.chartOfAccount.count({ where: { parentId: chartOfAccount.id } }) || await tx.financialAccount.count({ where: { chartAccountId: chartOfAccount.id } })) throw new Error("Account is in use (children or cash/bank accounts)");
//   await tx.chartOfAccount.delete({ where: { id: chartOfAccount.id } });
// }
// /** Kreye yon kont finansye (kès/bank) lye ak kont kontab 1000 oswa yon kont pitit 1000. */
// export async function createFinancialAccount(tx: Tx, input: { businessId: string; name: string; currency: string; chartAccountId: string; branchId?: string | null }) {
//   await tx.currency.findFirstOrThrow({ where: { businessId: input.businessId, code: input.currency } });
//   const accounts = await tx.chartOfAccount.findMany({ where: { businessId: input.businessId }, select: { id: true, code: true, parentId: true, isGroup: true, branchId: true } });
//   if (!accounts.some(account => account.id === input.chartAccountId)) throw new Error("Linked ledger account not found");
//   // Yon kont kès/bank se lajan fizik: li dwe lye ak yon kont "an kès" — 1000 oswa yon pitit 1000, epi pa yon gwoup (pa 1100 Kliyan, 1200 Envantè, ni "Mobile USA").
//   if (!isCashLedger(accounts, input.chartAccountId)) throw new Error(`Linked ledger account must be a cash account under ${CASH_ROOT_CODE} that is not a group`);
//   // Filyal: si kont kontab la (oswa gwoup li) pou yon filyal, kont kès la pou filyal sa a tou, otomatikman.
//   const ledgerBranch = effectiveBranchOf(accounts, input.chartAccountId);
//   if (ledgerBranch && input.branchId && input.branchId !== ledgerBranch) throw new Error("This ledger account belongs to another branch");
//   const branchId = ledgerBranch ?? await branchChoice(tx, input.businessId, input.branchId);
//   if (await tx.financialAccount.findUnique({ where: { businessId_name: { businessId: input.businessId, name: input.name } } })) throw new Error("A cash/bank account with this name exists");
//   return tx.financialAccount.create({ data: { ...input, branchId } });
// }
// /** Opening balances: Dr each cash/bank account (tagged) / Cr 2000 for opening debts / Cr (or Dr) 3000 Owner Capital = assets − debts. */
// export async function recordCapital(tx: Tx, input: { businessId: string; userId: string; date: Date; description?: string; lines: { financialAccountId: string; amount: number }[]; debts: { party: string; amount: number; currency: string; dueDate?: Date }[] }) {
//   if (!input.lines.length) throw new Error("Add at least one account balance");
//   const primary = (await tx.business.findUniqueOrThrow({ where: { id: input.businessId } })).primaryCurrency, code = async (accountCode: string) => (await tx.chartOfAccount.findUniqueOrThrow({ where: { businessId_code: { businessId: input.businessId, code: accountCode } } })).id;
//   const toPrimaryAmount = (amount: number, rate: NumericInput) => toDecimal(amount).mul(rate).toDecimalPlaces(2).toNumber(), lines = [], assets: number[] = [], liabs: number[] = [];
//   for (const line of input.lines) {
//     const financialAccount = await tx.financialAccount.findFirstOrThrow({ where: { id: line.financialAccountId, businessId: input.businessId } }), rate = await rateFor(tx, input.businessId, financialAccount.currency);
//     lines.push(journalLine(financialAccount.chartAccountId, "debit", line.amount, financialAccount.currency, rate, financialAccount.id)); assets.push(toPrimaryAmount(line.amount, rate));
//   }
//   if (input.debts.length) {
//     const payableAccountId = await code("2000");
//     for (const debt of input.debts) {
//       await tx.currency.findFirstOrThrow({ where: { businessId: input.businessId, code: debt.currency } }); const rate = await rateFor(tx, input.businessId, debt.currency);
//       lines.push(journalLine(payableAccountId, "credit", debt.amount, debt.currency, rate)); liabs.push(toPrimaryAmount(debt.amount, rate)); await tx.debt.create({ data: { businessId: input.businessId, kind: "PAYABLE", partyName: debt.party, amount: debt.amount, currency: debt.currency, dueDate: debt.dueDate } });
//     }
//   }
//   const equityAmount = equityPlug(assets, liabs); if (equityAmount !== 0) lines.push(equityAmount > 0 ? journalLine(await code("3000"), "credit", equityAmount, primary, 1) : journalLine(await code("3000"), "debit", -equityAmount, primary, 1));
//   return postEntry(tx, { businessId: input.businessId, date: input.date, description: input.description || "Opening capital & balances", source: "CAPITAL", createdBy: input.userId, lines });
// }
// /** Manual / corrective journal entry. A line picks either a ledger account or a cash/bank account (tagged, keeps balances right). */
// export async function manualEntry(tx: Tx, input: { businessId: string; userId: string; date: Date; description: string; lines: { accountId?: string; financialAccountId?: string; debit: number; credit: number; currency?: string }[] }) {
//   if (input.lines.length < 2) throw new Error("An entry needs at least two lines");
//   const primary = (await tx.business.findUniqueOrThrow({ where: { id: input.businessId } })).primaryCurrency, out = [];
//   for (const line of input.lines) {
//     if ((line.debit > 0) === (line.credit > 0)) throw new Error("Each line must have either a debit or a credit");
//     let accountId = line.accountId, currency = line.currency ?? primary, faId: string | undefined;
//     if (line.financialAccountId) { const financialAccount = await tx.financialAccount.findFirstOrThrow({ where: { id: line.financialAccountId, businessId: input.businessId } }); accountId = financialAccount.chartAccountId; currency = financialAccount.currency; faId = financialAccount.id; }
//     else { if (!accountId) throw new Error("Choose an account"); await tx.chartOfAccount.findFirstOrThrow({ where: { id: accountId, businessId: input.businessId } }); await tx.currency.findFirstOrThrow({ where: { businessId: input.businessId, code: currency } }); }
//     const rate = await rateFor(tx, input.businessId, currency); out.push(line.debit > 0 ? journalLine(accountId!, "debit", line.debit, currency, rate, faId) : journalLine(accountId!, "credit", line.credit, currency, rate, faId));
//   }
//   return postEntry(tx, { businessId: input.businessId, date: input.date, description: input.description, source: "MANUAL", createdBy: input.userId, lines: out });
// }
// /** Anile yon antre ak verifikasyon (pa yon reversal, pa deja anile, peryòd louvri). */
// export async function reverseChecked(tx: Tx, input: { id: string; businessId: string; userId: string; reason: string }) {
//   const journalEntry = await tx.journalEntry.findFirstOrThrow({ where: { id: input.id, businessId: input.businessId } });
//   if (journalEntry.reversalOfId) throw new Error("A reversal cannot be reversed – post a new entry instead");
//   if (await tx.journalEntry.findFirst({ where: { businessId: input.businessId, reversalOfId: journalEntry.id } })) throw new Error("Entry already reversed");
//   return reverseEntry(tx, journalEntry.id, input.userId, input.reason);
// }
// /** Kreye yon peryòd finansye ki pa chevoche ak lòt. */
// export async function createPeriod(tx: Tx, input: { businessId: string; name: string; start: Date; end: Date }) {
//   if (input.end <= input.start) throw new Error("End must be after start");
//   for (const period of await tx.financialPeriod.findMany({ where: { businessId: input.businessId } })) if (periodsOverlap({ start: period.startDate, end: period.endDate }, input)) throw new Error(`Overlaps period ${period.name}`);
//   return tx.financialPeriod.create({ data: { businessId: input.businessId, name: input.name, startDate: input.start, endDate: input.end } });
// }