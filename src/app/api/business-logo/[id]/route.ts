import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { getFile } from "@/lib/storage";
/** Voye logo antrepriz la, sèlman bay manm antrepriz la. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, uid = ((await auth())?.user as any)?.id as string | undefined; if (!uid) return new Response("Forbidden", { status: 403 });
  const businessMember = await db.businessMember.findFirst({ where: { userId: uid, businessId: id, active: true }, include: { business: true } }); if (!businessMember?.business.logo) return new Response("Not found", { status: 404 });
  const bytes = await getFile(businessMember.business.logo), ext = businessMember.business.logo.split(".").pop(); if (!bytes) return new Response("Not found", { status: 404 });
  return new Response(bytes as unknown as BodyInit, { headers: { "Content-Type": ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg", "X-Content-Type-Options": "nosniff", "Cache-Control": "private, max-age=300" } });
}
