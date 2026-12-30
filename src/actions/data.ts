// "use server";
// import { AppError } from "@/lib/app-error";
// import { z } from "zod";
// import { db } from "@/lib/db";
// import { getRequestContext } from "@/lib/context";
// import { safe } from "@/lib/safe";
// import { audit } from "@/lib/audit";
// import { parseCsv, toRecords } from "@/lib/csv";
// import { importRows } from "@/lib/imports";
// import { ENTITIES, TEMPLATES } from "@/lib/exports";

// /** Lis tip done ou ka ekspòte/enpòte ak pèmisyon itilizatè a pou chak. */
// export async function dataMeta() {
//   const context = await getRequestContext();
//   const entities = Object.entries(ENTITIES).map(([key, value]) => ({ key: key, canExport: context.perms.has(value.exp), canImport: "imp" in value && context.perms.has(value.imp as string) }));
//   return { entities: entities.filter(entity => entity.canExport || entity.canImport), templates: TEMPLATES };
// }
// /** Enpòte pwodui, kliyan oswa founisè depi yon fichye CSV, apre validasyon. */
// export async function importCsv(input: unknown) {
//   return safe(async () => {
//     const data = z.object({ entity: z.enum(["products", "customers", "suppliers"]), csv: z.string().min(1).max(5_000_000) }).parse(input);
//     const context = await getRequestContext(ENTITIES[data.entity].imp);
//     const table = parseCsv(data.csv), missing = TEMPLATES[data.entity].slice(0, 2).filter(header => !(table[0] ?? []).map(cell => cell.trim()).includes(header));
//     if (missing.length) throw new AppError("Missing columns: " + missing.join(", "));
//     return db.$transaction(async tx => { const importResult = await importRows(tx, { businessId: context.businessId, entity: data.entity, records: toRecords(table) }); if (!importResult.errors.length) await audit(tx, context, "IMPORT", data.entity, context.businessId, { created: importResult.created, updated: importResult.updated }); return importResult; }, { timeout: 120000 });
//   });
// }
