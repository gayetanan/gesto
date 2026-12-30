// "use server";
// import { AppError } from "@/lib/app-error";
// import { z } from "zod";
// import { revalidatePath } from "next/cache";
// import { db } from "@/lib/db";
// import { getRequestContext } from "@/lib/context";
// import { safe } from "@/lib/safe";
// import { audit } from "@/lib/audit";

// /** Chaje done asistan konfigirasyon an (filyal, deviz, to chanj). */
// export async function setupData() {
//   const context = await getRequestContext("business:update"), primary = context.business.primaryCurrency;
//   const [branches, currencyValue, rates] = await Promise.all([db.branch.findMany({ where: { businessId: context.businessId }, orderBy: [{ isDefault: "desc" }, { name: "asc" }] }),
//   db.currency.findMany({ where: { businessId: context.businessId } }), db.exchangeRate.findMany({ where: { businessId: context.businessId, toCode: primary }, orderBy: { effectiveDate: "desc" } })]);
//   return {
//     business: context.business.name, primary,
//     branches: branches.map(branch => ({ id: branch.id, name: branch.name, address: branch.address ?? "", phone: branch.phone ?? "" })),
//     foreign: currencyValue.filter(currency => currency.code !== primary).map(currency => ({ code: currency.code, rate: Number(rates.find(rate => rate.fromCode === currency.code)?.rate ?? 0) }))
//   };
// }

// const branch = z.object({ id: z.string().optional(), name: z.string().trim().min(2).max(60), address: z.string().trim().max(200).optional(), phone: z.string().trim().max(40).optional() });
// /** Onboarding step 2: main branch details, extra branches (each gets a warehouse), today's rate for each foreign currency. Safe to re-submit. */
// export async function completeSetup(input: unknown) {
//   console.log(input)
//   return safe(async () => {
//     const context = await getRequestContext("business:update");
//     const dataValue = z.object({ branches: z.array(branch).min(1).max(30), rates: z.array(z.object({ code: z.string().length(3), rate: z.coerce.number().min(0) })).default([]) }).parse(input);
//     const names = dataValue.branches.map(branch => branch.name.toLowerCase()); if (new Set(names).size !== names.length) throw new AppError("Branch names must be unique");
//     const primary = context.business.primaryCurrency, valid = new Set((await db.currency.findMany({ where: { businessId: context.businessId } })).map(currency => currency.code));
//     await db.$transaction(async tx => {
//       for (const branchValue of dataValue.branches.filter(branch => branch.id)) await tx.branch.findFirstOrThrow({ where: { id: branchValue.id, businessId: context.businessId } });
//       const clash = await tx.branch.findFirst({ where: { businessId: context.businessId, name: { in: dataValue.branches.map(branch => branch.name), mode: "insensitive" }, id: { notIn: dataValue.branches.map(branch => branch.id).filter(Boolean) as string[] } } });
//       if (clash) throw new AppError(`Branch "${clash.name}" already exists`);
//       for (const branchValue of dataValue.branches) {
//         const data = { name: branchValue.name, address: branchValue.address || null, phone: branchValue.phone || null };
//         if (branchValue.id) await tx.branch.update({ where: { id: branchValue.id }, data });
//         else { const branch = await tx.branch.create({ data: { ...data, businessId: context.businessId } }); await tx.warehouse.create({ data: { businessId: context.businessId, branchId: branch.id, name: `${branchValue.name} Warehouse`, isDefault: true } }); }
//       }
//       for (const rateValue of dataValue.rates.filter(rate => rate.rate > 0)) {
//         if (!valid.has(rateValue.code) || rateValue.code === primary) throw new AppError("Unknown currency " + rateValue.code);
//         const last = await tx.exchangeRate.findFirst({ where: { businessId: context.businessId, fromCode: rateValue.code, toCode: primary }, orderBy: { effectiveDate: "desc" } });
//         if (!last || Number(last.rate) !== rateValue.rate) await tx.exchangeRate.create({ data: { businessId: context.businessId, fromCode: rateValue.code, toCode: primary, rate: rateValue.rate, effectiveDate: new Date(), createdBy: context.userId } });
//       }
//       await tx.businessSetting.upsert({ where: { businessId_key: { businessId: context.businessId, key: "onboarding_done" } }, update: { value: true }, create: { businessId: context.businessId, key: "onboarding_done", value: true } });
//       await audit(tx, context, "ONBOARDING_SETUP", "Business", context.businessId, { branches: dataValue.branches.length, rates: dataValue.rates.filter(rate => rate.rate > 0).length });
//     }, { timeout: 30000 });
//     revalidatePath("/dashboard", "layout");
//   });
// }
