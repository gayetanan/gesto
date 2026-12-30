// "use server";
// import { revalidatePath } from "next/cache";
// import { db } from "@/lib/db";
// import { getRequestContext } from "@/lib/context";
// import { safe } from "@/lib/safe";
// import { refreshOverdue } from "@/lib/finance";
// import { checkLowStock } from "@/lib/notify";

// /** Lis notifikasyon itilizatè a (pa li oswa pou tout antrepriz la). */
// export async function listNotifications() {
//   const context = await getRequestContext();
//   const rows = await db.notification.findMany({ where: { businessId: context.businessId, OR: [{ userId: null }, { userId: context.userId }] }, orderBy: { createdAt: "desc" }, take: 100 });
//   return rows.map(notification => ({ id: notification.id, type: notification.type, message: notification.message, read: notification.read, date: notification.createdAt.toISOString().slice(0, 16).replace("T", " ") }));
// }
// /** Make tout notifikasyon itilizatè a kòm li. */
// export async function markAllRead() {
//   return safe(async () => { const context = await getRequestContext(); await db.notification.updateMany({ where: { businessId: context.businessId, read: false, OR: [{ userId: null }, { userId: context.userId }] }, data: { read: true } }); revalidatePath("/dashboard", "layout"); });
// }
// /** Scans overdue debts and low stock now (also run daily by /api/cron/daily). */
// export async function checkAlertsNow() {
//   return safe(async () => { const context = await getRequestContext();
//     const alertCounts = await db.$transaction(async tx => ({ overdue: await refreshOverdue(tx, context.businessId), lowStock: await checkLowStock(tx, context.businessId, context.warehouseId) })); revalidatePath("/dashboard", "layout"); return alertCounts; });
// }
