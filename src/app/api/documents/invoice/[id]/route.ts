import { db } from "@/lib/db";
import { getDocumentContext } from "@/actions/documents";
import { loadSaleDocument } from "@/lib/documents";
import { renderInvoicePdf } from "@/lib/invoicepdf";
import { pdfLabels } from "@/lib/doclabels";
import { getFile } from "@/lib/storage";
import { getLocale } from "@/i18n/server";
/** Invoice PDF (Letter). Session + print permission + tenant/branch scope. ?inline=1 opens in the browser. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; let context;
  try { context = await getDocumentContext(); } catch { return new Response("Forbidden", { status: 403 }); }
  const doc = await loadSaleDocument(db, { businessId: context.businessId, orderId: id, userId: context.userId, branchId: context.member.branchId }); if (!doc) return new Response("Not found", { status: 404 });
  const logo = doc.business.logoKey ? await getFile(doc.business.logoKey) : null, ext = doc.business.logoKey?.split(".").pop();
  const bytes = await renderInvoicePdf(doc, pdfLabels(await getLocale()), logo ? { bytes: logo, mime: ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg" } : null);
  const inline = new URL(req.url).searchParams.get("inline") === "1";
  return new Response(bytes as unknown as BodyInit, { headers: { "Content-Type": "application/pdf", "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${doc.invoiceNumber}.pdf"`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
}
