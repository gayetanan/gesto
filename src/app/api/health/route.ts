import { db } from "@/lib/db";
/** Liveness/readiness probe for uptime monitors: no auth, no data, only "is the database reachable". */
export async function GET() {
  try { await db.$queryRaw`SELECT 1`; return Response.json({ ok: true }); } catch { return Response.json({ ok: false }, { status: 503 }); }
}
