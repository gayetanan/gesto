// import { AppError } from "@/lib/app-error";
// import { postEntry, reverseEntry } from "./accounting";
// import { toDecimal, ensureAccount, journalLine, type Tx } from "./ledger";
// /** Awondi a 2 desimal. */
// export const round2 = (value: number) => Math.round(value * 100) / 100;
// /** gross = base + allowances; statutory-style deduction = gross × pct; net = gross − deduction − extra deductions. */
// export function computeLine(input: { base: number; allowances: number; deductionPct: number; extraDeductions: number }) {
//   const gross = round2(input.base + input.allowances), deductions = round2((gross * input.deductionPct) / 100);
//   return { gross, deductions, net: round2(gross - deductions - input.extraDeductions) };
// }
// const periodEnd = (period: string) => { const [year, month] = period.split("-").map(Number); return new Date(Date.UTC(year, month, 0, 12)); };
// const accounts = async (tx: Tx, businessId: string) => ({ exp: await ensureAccount(tx, businessId, "5150", "Salaries Expense", "EXPENSE"), pay: await ensureAccount(tx, businessId, "2100", "Salaries Payable", "LIABILITY"), ded: await ensureAccount(tx, businessId, "2200", "Payroll Deductions Payable", "LIABILITY") });
// /** Rekalkile total pewòl la (brit, retni, nèt) apre chanjman. */
// async function recalculateRunTotals(tx: Tx, runId: string) {
//   const payrollLines = await tx.payrollLine.findMany({ where: { runId } });
//   const gross = payrollLines.reduce((total, item) => total + Number(item.base) + Number(item.allowances), 0), deductions = payrollLines.reduce((total, item) => total + Number(item.deductions) + Number(item.extraDeductions), 0);
//   await tx.payrollRun.update({ where: { id: runId }, data: { gross: round2(gross), deductions: round2(deductions), net: round2(gross - deductions) } });
// }
// /** Kreye bouyon pewòl pou yon mwa (YYYY-MM) ak tout anplwaye aktif. */
// export async function createRun(tx: Tx, input: { businessId: string; period: string; userId: string }) {
//   if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(input.period)) throw new AppError("Period must be YYYY-MM");
//   if (await tx.payrollRun.findUnique({ where: { businessId_period: { businessId: input.businessId, period: input.period } } })) throw new AppError("A payroll run already exists for this period");
//   const emps = await tx.employee.findMany({ where: { businessId: input.businessId, active: true, hireDate: { lte: periodEnd(input.period) } } });
//   if (!emps.length) throw new AppError("No active employees for this period");
//   const run = await tx.payrollRun.create({ data: { businessId: input.businessId, period: input.period, createdBy: input.userId } });
//   for (const employee of emps) { const computed = computeLine({ base: Number(employee.baseSalary), allowances: 0, deductionPct: Number(employee.deductionPct), extraDeductions: 0 });
//     await tx.payrollLine.create({ data: { runId: run.id, employeeId: employee.id, employeeName: employee.name, branchId: employee.branchId, base: employee.baseSalary, deductions: computed.deductions, net: computed.net } }); }
//   await recalculateRunTotals(tx, run.id); return run;
// }
// /** Modifye alokasyon/retni yon liy pewòl an bouyon. */
// export async function updateLine(tx: Tx, input: { lineId: string; businessId: string; allowances: number; extraDeductions: number }) {
//   const payrollLine = await tx.payrollLine.findFirstOrThrow({ where: { id: input.lineId, run: { businessId: input.businessId } }, include: { run: true } });
//   if (payrollLine.run.status !== "DRAFT") throw new AppError("Only draft runs can be edited");
//   const employee = await tx.employee.findUniqueOrThrow({ where: { id: payrollLine.employeeId } }), computed = computeLine({ base: Number(payrollLine.base), allowances: input.allowances, deductionPct: Number(employee.deductionPct), extraDeductions: input.extraDeductions });
//   if (computed.net < 0) throw new AppError("Net pay cannot be negative");
//   await tx.payrollLine.update({ where: { id: payrollLine.id }, data: { allowances: input.allowances, deductions: computed.deductions, extraDeductions: input.extraDeductions, net: computed.net } }); await recalculateRunTotals(tx, payrollLine.runId);
// }
// /** Accrual: Dr 5150 Salaries Expense (gross) / Cr 2100 Salaries Payable (net) / Cr 2200 Deductions Payable — one entry per branch so branch reports carry their payroll. */
// export async function postRun(tx: Tx, input: { runId: string; businessId: string; userId: string }) {
//   const run = await tx.payrollRun.findFirstOrThrow({ where: { id: input.runId, businessId: input.businessId }, include: { lines: true } });
//   if (run.status !== "DRAFT") throw new AppError("Run already posted"); if (!run.lines.length) throw new AppError("Empty run");
//   const business = (await tx.business.findUniqueOrThrow({ where: { id: input.businessId } })).primaryCurrency, accountsValue = await accounts(tx, input.businessId), by = new Map<string, typeof run.lines>();
//   for (const line of run.lines) by.set(line.branchId ?? "", [...(by.get(line.branchId ?? "") ?? []), line]);
//   for (const [branch, linesValue] of by) {
//     const gross = linesValue.reduce((total, line) => total.add(line.base).add(line.allowances), toDecimal(0)), deductions = linesValue.reduce((total, line) => total.add(line.deductions).add(line.extraDeductions), toDecimal(0)), net = gross.sub(deductions);
//     const lines = [journalLine(accountsValue.exp, "debit", gross, business, 1), journalLine(accountsValue.pay, "credit", net, business, 1)]; if (deductions.gt(0)) lines.push(journalLine(accountsValue.ded, "credit", deductions, business, 1));
//     await postEntry(tx, { businessId: input.businessId, branchId: branch || undefined, date: periodEnd(run.period), description: `Payroll ${run.period}`, source: "PAYROLL", sourceId: run.id, createdBy: input.userId, lines });
//   }
//   await tx.payrollRun.update({ where: { id: run.id }, data: { status: "POSTED" } });
// }
// /** Peye swa salè nèt swa retni yo depi yon kont finansye (antre kontab). */
// async function payout(tx: Tx, input: { runId: string; businessId: string; userId: string; financialAccountId: string }, side: "net" | "ded") {
//   const run = await tx.payrollRun.findFirstOrThrow({ where: { id: input.runId, businessId: input.businessId } });
//   const financialAccount = await tx.financialAccount.findFirstOrThrow({ where: { id: input.financialAccountId, businessId: input.businessId } }), business = (await tx.business.findUniqueOrThrow({ where: { id: input.businessId } })).primaryCurrency;
//   if (financialAccount.currency !== business) throw new AppError("Use a " + business + " account"); const accountsValue = await accounts(tx, input.businessId), amount = side === "net" ? run.net : run.deductions;
//   await postEntry(tx, { businessId: input.businessId, description: `${side === "net" ? "Net pay" : "Deductions remitted"} ${run.period}`, source: side === "net" ? "PAYROLL_PAYMENT" : "PAYROLL_REMITTANCE", sourceId: run.id, createdBy: input.userId,
//     lines: [journalLine(side === "net" ? accountsValue.pay : accountsValue.ded, "debit", amount, business, 1), journalLine(financialAccount.chartAccountId, "credit", amount, business, 1, financialAccount.id)] });
//   return run;
// }
// /** Peye salè nèt yon pewòl ki valide. */
// export async function payRun(tx: Tx, input: { runId: string; businessId: string; userId: string; financialAccountId: string }) {
//   const payrollRun = await tx.payrollRun.findFirstOrThrow({ where: { id: input.runId, businessId: input.businessId } });
//   if (payrollRun.status !== "POSTED" || payrollRun.paidAt) throw new AppError("Run must be posted and unpaid");
//   await payout(tx, input, "net"); await tx.payrollRun.update({ where: { id: payrollRun.id }, data: { status: "PAID", paidAt: new Date() } });
// }
// /** Peye leta retni yon pewòl. */
// export async function remitDeductions(tx: Tx, input: { runId: string; businessId: string; userId: string; financialAccountId: string }) {
//   const payrollRun = await tx.payrollRun.findFirstOrThrow({ where: { id: input.runId, businessId: input.businessId } });
//   if (!["POSTED", "PAID"].includes(payrollRun.status) || payrollRun.remittedAt || payrollRun.deductions.lte(0)) throw new AppError("Nothing to remit");
//   await payout(tx, input, "ded"); await tx.payrollRun.update({ where: { id: payrollRun.id }, data: { remittedAt: new Date() } });
// }
// /** Anile yon pewòl valide ki poko peye. */
// export async function reverseRun(tx: Tx, input: { runId: string; businessId: string; userId: string; reason: string }) {
//   const payrollRun = await tx.payrollRun.findFirstOrThrow({ where: { id: input.runId, businessId: input.businessId } });
//   if (payrollRun.status !== "POSTED" || payrollRun.paidAt || payrollRun.remittedAt) throw new AppError("Only posted, unpaid runs can be reversed");
//   for (const entry of await tx.journalEntry.findMany({ where: { businessId: input.businessId, source: "PAYROLL", sourceId: payrollRun.id } })) await reverseEntry(tx, entry.id, input.userId, input.reason);
//   await tx.payrollRun.update({ where: { id: payrollRun.id }, data: { status: "REVERSED" } });
// }
