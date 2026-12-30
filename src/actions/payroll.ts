// "use server";
// import { AppError } from "@/lib/app-error";
// import { z } from "zod";
// import { revalidatePath } from "next/cache";
// import { db } from "@/lib/db";
// import { getRequestContext } from "@/lib/context";
// import { safe } from "@/lib/safe";
// import { audit } from "@/lib/audit";
// import { createRun, updateLine, postRun, payRun, remitDeductions, reverseRun } from "@/lib/payroll";

// /** Payroll is sensitive: only members NOT bound to a single branch may use it. */
// async function payrollContext(perm: string) { const context = await getRequestContext(perm); if (context.member.branchId) throw new AppError("FORBIDDEN_BRANCH"); return context; }
// const day = (date: Date | null) => (date ? date.toISOString().slice(0, 10) : "");
// const refreshPages = (id?: string) => { revalidatePath("/dashboard/payroll"); if (id) revalidatePath(`/dashboard/payroll/${id}`); };

// /** Chaje done paj pewòl la: anplwaye, pewòl, filyal. */
// export async function payrollData() {
//   const context = await payrollContext("payroll:read");
//   const [emps, runs, branches] = await Promise.all([db.employee.findMany({ where: { businessId: context.businessId }, orderBy: { name: "asc" } }), db.payrollRun.findMany({ where: { businessId: context.businessId }, orderBy: { period: "desc" }, take: 36 }), db.branch.findMany({ where: { businessId: context.businessId } })]);
//   const branchNameById = new Map(branches.map(branch => [branch.id, branch.name]));
//   return { primary: context.business.primaryCurrency, branches: branches.map(branch => ({ id: branch.id, name: branch.name })), flags: { create: context.perms.has("payroll:create"), update: context.perms.has("payroll:update") },
//     employees: emps.map(employee => ({ id: employee.id, code: employee.code, name: employee.name, position: employee.position ?? "", hire: day(employee.hireDate), base: Number(employee.baseSalary), pct: Number(employee.deductionPct), branchId: employee.branchId ?? "", branch: branchNameById.get(employee.branchId ?? "") ?? "", active: employee.active, email: employee.email ?? "", phone: employee.phone ?? "" })),
//     runs: runs.map(run => ({ id: run.id, period: run.period, status: run.status, gross: Number(run.gross), deductions: Number(run.deductions), net: Number(run.net) })) };
// }
// /** Kreye oswa modifye yon anplwaye (salè, pòs, dat anbochaj). */
// export async function saveEmployee(input: unknown) {
//   return safe(async () => {
//     const dataValue = z.object({ id: z.string().optional(), code: z.string().min(1), name: z.string().min(2), position: z.string().optional(), hireDate: z.string(), baseSalary: z.coerce.number().min(0), deductionPct: z.coerce.number().min(0).max(100).default(0),
//       branchId: z.string().optional(), email: z.string().optional(), phone: z.string().optional(), active: z.coerce.boolean().default(true) }).parse(input);
//     const context = await payrollContext(dataValue.id ? "payroll:update" : "payroll:create");
//     if (dataValue.branchId) await db.branch.findFirstOrThrow({ where: { id: dataValue.branchId, businessId: context.businessId } });
//     const data = { code: dataValue.code, name: dataValue.name, position: dataValue.position || null, hireDate: new Date(dataValue.hireDate + "T12:00:00Z"), baseSalary: dataValue.baseSalary, deductionPct: dataValue.deductionPct, branchId: dataValue.branchId || null, email: dataValue.email || null, phone: dataValue.phone || null, active: dataValue.active };
//     await db.$transaction(async tx => {
//       if (dataValue.id) { await tx.employee.findFirstOrThrow({ where: { id: dataValue.id, businessId: context.businessId } }); await tx.employee.update({ where: { id: dataValue.id }, data }); await audit(tx, context, "EMPLOYEE_UPDATE", "Employee", dataValue.id, dataValue); }
//       else { if (await tx.employee.findUnique({ where: { businessId_code: { businessId: context.businessId, code: dataValue.code } } })) throw new AppError("Employee code already exists"); const employee = await tx.employee.create({ data: { ...data, businessId: context.businessId } }); await audit(tx, context, "EMPLOYEE_CREATE", "Employee", employee.id, dataValue); }
//     }); refreshPages(); });
// }
// /** Kreye yon bouyon pewòl pou yon peryòd ak tout anplwaye aktif yo. */
// export async function createRunAction(period: string) {
//   return safe(async () => { const context = await payrollContext("payroll:create");
//     const runValue = await db.$transaction(async tx => { const run = await createRun(tx, { businessId: context.businessId, period, userId: context.userId }); await audit(tx, context, "PAYROLL_RUN_CREATE", "PayrollRun", run.id, { period }); return run; }, { timeout: 30000 }); refreshPages(); return { id: runValue.id }; });
// }
// /** Chaje yon pewòl ak liy pa anplwaye. */
// export async function getRun(id: string) {
//   const context = await payrollContext("payroll:read");
//   const payrollRun = await db.payrollRun.findFirstOrThrow({ where: { id, businessId: context.businessId }, include: { lines: { orderBy: { employeeName: "asc" } } } });
//   const financialAccounts = (await db.financialAccount.findMany({ where: { businessId: context.businessId, active: true, currency: context.business.primaryCurrency } })).map(account => ({ id: account.id, name: account.name }));
//   return { id: payrollRun.id, period: payrollRun.period, status: payrollRun.status, gross: Number(payrollRun.gross), deductions: Number(payrollRun.deductions), net: Number(payrollRun.net), paid: !!payrollRun.paidAt, remitted: !!payrollRun.remittedAt, accounts: financialAccounts, currency: context.business.primaryCurrency,
//     flags: { update: context.perms.has("payroll:update"), approve: context.perms.has("payroll:approve"), cancel: context.perms.has("payroll:cancel") },
//     lines: payrollRun.lines.map(line => ({ id: line.id, name: line.employeeName, base: Number(line.base), allowances: Number(line.allowances), deductions: Number(line.deductions), extra: Number(line.extraDeductions), net: Number(line.net) })) };
// }
// /** Modifye alokasyon/retni sou yon liy pewòl an bouyon. */
// export async function updateLineAction(input: unknown) {
//   return safe(async () => { const context = await payrollContext("payroll:update"); const data = z.object({ lineId: z.string(), runId: z.string(), allowances: z.coerce.number().min(0), extraDeductions: z.coerce.number().min(0) }).parse(input);
//     await db.$transaction(async tx => { await updateLine(tx, { lineId: data.lineId, businessId: context.businessId, allowances: data.allowances, extraDeductions: data.extraDeductions }); await audit(tx, context, "PAYROLL_LINE_UPDATE", "PayrollLine", data.lineId, data); }); refreshPages(data.runId); });
// }
// /** Efase yon pewòl ki toujou an bouyon. */
// export async function deleteRunAction(id: string) {
//   return safe(async () => { const context = await payrollContext("payroll:cancel"); const payrollRun = await db.payrollRun.findFirstOrThrow({ where: { id, businessId: context.businessId } }); if (payrollRun.status !== "DRAFT") throw new AppError("Only draft runs can be deleted");
//     await db.$transaction(async tx => { await tx.payrollRun.delete({ where: { id } }); await audit(tx, context, "PAYROLL_RUN_DELETE", "PayrollRun", id, { period: payrollRun.period }); }); refreshPages(); });
// }
// /** Valide pewòl la: anrejistre chaj salè ak retni nan jounal la. */
// export async function postRunAction(id: string) {
//   return safe(async () => { const context = await payrollContext("payroll:approve"); await db.$transaction(async tx => { await postRun(tx, { runId: id, businessId: context.businessId, userId: context.userId }); await audit(tx, context, "PAYROLL_POST", "PayrollRun", id); }, { timeout: 30000 }); refreshPages(id); });
// }
// const paymentSchema = z.object({ runId: z.string(), financialAccountId: z.string() });
// /** Peye salè nèt anplwaye yo depi yon kont finansye. */
// export async function payRunAction(input: unknown) {
//   return safe(async () => { const context = await payrollContext("payroll:approve"); const data = paymentSchema.parse(input); await db.$transaction(async tx => { await payRun(tx, { ...data, businessId: context.businessId, userId: context.userId }); await audit(tx, context, "PAYROLL_PAY", "PayrollRun", data.runId, data); }); refreshPages(data.runId); });
// }
// /** Peye leta retni yo (taks, ONA…) ki te kenbe sou salè. */
// export async function remitAction(input: unknown) {
//   return safe(async () => { const context = await payrollContext("payroll:approve"); const data = paymentSchema.parse(input); await db.$transaction(async tx => { await remitDeductions(tx, { ...data, businessId: context.businessId, userId: context.userId }); await audit(tx, context, "PAYROLL_REMIT", "PayrollRun", data.runId, data); }); refreshPages(data.runId); });
// }
// /** Anile yon pewòl ki valide ak antre envès. */
// export async function reverseRunAction(id: string, reason: string) {
//   return safe(async () => { const context = await payrollContext("payroll:cancel"); await db.$transaction(async tx => { await reverseRun(tx, { runId: id, businessId: context.businessId, userId: context.userId, reason: reason || "n/a" }); await audit(tx, context, "PAYROLL_REVERSE", "PayrollRun", id, undefined, reason); }); refreshPages(id); });
// }
// /** Done fich pewòl (payslip) yon anplwaye. */
// export async function payslipData(runId: string, lineId: string) {
//   const context = await payrollContext("payroll:read");
//   const payrollLine = await db.payrollLine.findFirstOrThrow({ where: { id: lineId, runId, run: { businessId: context.businessId } }, include: { run: true } });
//   const employee = await db.employee.findUnique({ where: { id: payrollLine.employeeId } });
//   return { business: context.business.name, currency: context.business.primaryCurrency, period: payrollLine.run.period, status: payrollLine.run.status, name: payrollLine.employeeName, code: employee?.code ?? "", position: employee?.position ?? "", base: Number(payrollLine.base), allowances: Number(payrollLine.allowances), deductions: Number(payrollLine.deductions), extra: Number(payrollLine.extraDeductions), net: Number(payrollLine.net), pct: Number(employee?.deductionPct ?? 0) };
// }
