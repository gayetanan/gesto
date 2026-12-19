import { db } from "@/lib/db";
import { getRequestContext } from "@/lib/context";
import { getFile } from "@/lib/storage";
import { ATTACH_MODULE } from "@/lib/uploads";
const ALLOWED_TYPES = new Set(["application/pdf", "image/png", "image/jpeg", "image/webp"]);
/** Telechaje yon fichye atache, sèlman si itilizatè a gen dwa sou objè a. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const context = await getRequestContext(), attachment = await db.attachment.findFirst({ where: { id, businessId: context.businessId } });
    if (!attachment?.key || !ALLOWED_TYPES.has(attachment.mime ?? "")) return new Response("Not found", { status: 404 });
    if (!context.perms.has(`${ATTACH_MODULE[attachment.entity]}:read`)) return new Response("Forbidden", { status: 403 });
    const bytes = await getFile(attachment.key); if (!bytes) return new Response("Not found", { status: 404 });
    return new Response(bytes as unknown as BodyInit, { headers: { "Content-Type": attachment.mime!, "Content-Disposition": `inline; filename="${attachment.name.replace(/"/g, "")}"`, "X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store" } });
  } catch { return new Response("Forbidden", { status: 403 }); }
}
