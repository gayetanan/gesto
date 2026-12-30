// /** Ekri yon liy nan jounal odit la (kiyès, kisa, kilè, poukisa). */
// export async function audit(
//   tx: any,
//   actorContext: { businessId: string; branchId?: string; userId: string },
//   action: string,
//   entity: string,
//   entityId: string,
//   next?: unknown,
//   reason?: string,
// ) {
//   await tx.auditLog.create({
//     data: {
//       businessId: actorContext.businessId,
//       branchId: actorContext.branchId,
//       userId: actorContext.userId,
//       action,
//       entity,
//       entityId,
//       next: next as any,
//       reason,
//     },
//   });
// }
