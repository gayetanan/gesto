import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { getFile } from "@/lib/storage";
const MIME: Record<string, string> = { png: "image/png", jpg: "image/jpeg", webp: "image/webp" };
/** Voye foto yon pwodui, sèlman bay manm antrepriz la. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, uid = ((await auth())?.user as any)?.id as string | undefined; if (!uid) return new Response("Forbidden", { status: 403 });
  const product = await db.product.findUnique({ where: { id }, select: { businessId: true, image: true } }); if (!product?.image) return new Response("Not found", { status: 404 });
  if (!(await db.businessMember.findFirst({ where: { userId: uid, businessId: product.businessId, active: true } }))) return new Response("Forbidden", { status: 403 });
  const bytes = await getFile(product.image); if (!bytes) return new Response("Not found", { status: 404 });
  return new Response(bytes as unknown as BodyInit, { headers: { "Content-Type": MIME[product.image.split(".").pop() ?? ""] ?? "application/octet-stream", "X-Content-Type-Options": "nosniff", "Cache-Control": "private, max-age=300" } });
}
