import { isAppError, errorCode } from "@/lib/app-error";
import { newRef } from "@/lib/internal-error";
import { db } from "@/lib/db";
import { getRequestContext } from "@/lib/context";
import { ENTITIES, exportRows, type Entity } from "@/lib/exports";
import { toCsv, csvSafe } from "@/lib/csv";

/** Ekspòte done (pwodui, kliyan, lavant…) an CSV oswa Excel. */
export async function GET(req: Request, { params }: { params: Promise<{ entity: string }> }) {
  const { entity } = await params;
  if (!(entity in ENTITIES)) return new Response("Unknown entity", { status: 404 });
  try {
    const context = await getRequestContext(ENTITIES[entity as Entity].exp);
    const { head, rows } = await exportRows(db, context.businessId, entity as Entity, context.member.branchId ?? undefined);
    const xlsx = new URL(req.url).searchParams.get("format") === "xlsx", name = `${entity}-${new Date().toISOString().slice(0, 10)}`;
    if (!xlsx) return new Response("\uFEFF" + toCsv(head, rows), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}.csv"` } });
    const ExcelJS = (await import("exceljs")).default, wb = new ExcelJS.Workbook(), ws = wb.addWorksheet(entity);
    ws.addRow(head).font = { bold: true }; rows.forEach(row => ws.addRow(row.map(csvSafe)));
    return new Response(new Uint8Array(await wb.xlsx.writeBuffer() as ArrayBuffer), { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename="${name}.xlsx"` } });
  } catch (error) {
    if (isAppError(error, "UNAUTHENTICATED")) return new Response("Unauthorized", { status: 401 });
    if (isAppError(error)) return new Response(error.message, { status: errorCode(error) === "FORBIDDEN" ? 403 : 400 });
    const ref = newRef(); console.error(`[export-error ${ref}]`, error);
    return new Response(`Internal error (ref ${ref})`, { status: 500 });
  }
}
