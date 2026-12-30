// "use server";
// import { z } from "zod";
// import { db } from "@/lib/db";
// import { getRequestContext } from "@/lib/context";
// import { safe } from "@/lib/safe";
// /** Audit trail viewer (audit:read — Admin by default). Cursor pagination, newest first. */
// export async function auditQuery(input: unknown) {
//   return safe(async () => {
//     const context = await getRequestContext("audit:read"), data = z.object({ q: z.string().max(60).optional(), from: z.string().optional(), to: z.string().optional(), cursor: z.string().optional() }).parse(input);
//     const range = { ...(data.from ? { gte: new Date(data.from + "T00:00:00Z") } : {}), ...(data.to ? { lte: new Date(data.to + "T23:59:59.999Z") } : {}) };
//     const rows = await db.auditLog.findMany({ where: { businessId: context.businessId, ...(Object.keys(range).length ? { createdAt: range } : {}), ...(data.q ? { OR: [{ action: { contains: data.q, mode: "insensitive" } }, { entity: { contains: data.q, mode: "insensitive" } }, { entityId: data.q }] } : {}), ...(context.member.branchId ? { branchId: context.member.branchId } : {}) },
//       orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 101, ...(data.cursor ? { cursor: { id: data.cursor }, skip: 1 } : {}) });
//     const users = new Map((await db.user.findMany({ where: { id: { in: [...new Set(rows.map(logEntry => logEntry.userId))] } }, select: { id: true, name: true } })).map(user => [user.id, user.name]));
//     return { next: rows.length > 100 ? rows[99].id : null, rows: rows.slice(0, 100).map(logEntry => ({ id: logEntry.id, date: logEntry.createdAt.toISOString().slice(0, 19).replace("T", " "), user: users.get(logEntry.userId) ?? logEntry.userId, action: logEntry.action, entity: logEntry.entity, entityId: logEntry.entityId ?? "", reason: logEntry.reason ?? "", details: logEntry.next ? JSON.stringify(logEntry.next).slice(0, 400) : "" })) };
//   });
// }
