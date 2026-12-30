// import { cache } from "react";
// import { cookies } from "next/headers";
// import { db } from "./db";
// import { auth } from "./auth";
// import { twofaRequired } from "./policy";
// import { AppError } from "./app-error";
// const include = { business: true, user: { select: { totpEnabled: true } }, role: { include: { permissions: { include: { permission: true } } } } } as const;

// /**
//  * Chaje kontèks la yon sèl fwa pa demann (React `cache`): layout la, paj la ak aksyon yo pataje menm rezilta a
//  * olye chak fè 4-5 query. Kle cache la gen cookie `biz`/`branch` yo: si yon aksyon chanje yo, kontèks la rechaje.
//  */
// const loadContext = cache(async (want: string | undefined, pref: string | undefined) => {
//   const userId = ((await auth())?.user as any)?.id as string | undefined;

//   if (!userId) throw new AppError("UNAUTHENTICATED");

//   const membership = (want ? await db.businessMember.findFirst({ where: { userId, active: true, businessId: want }, include }) : null) ?? await db.businessMember.findFirst({ where: { userId, active: true }, orderBy: { id: "asc" }, include });

//   if (!membership) throw new AppError("NO_BUSINESS");

//   const perms = new Set(membership.role.permissions.map(permission => permission.permission.code));

//   const businessSetting = await db.businessSetting.findUnique({ where: { businessId_key: { businessId: membership.businessId, key: "require_2fa" } } });

//   if (twofaRequired(businessSetting?.value as string | undefined, membership.role) && !membership.user.totpEnabled) throw new AppError("TWOFA_REQUIRED");

//   const branch = membership.branchId
//     ? await db.branch.findFirstOrThrow({ where: { id: membership.branchId, businessId: membership.businessId } })
//     : (pref ? await db.branch.findFirst({ where: { id: pref, businessId: membership.businessId } }) : null) ?? await db.branch.findFirstOrThrow({ where: { businessId: membership.businessId }, orderBy: { isDefault: "desc" } });
//   const warehouse = await db.warehouse.findFirst({ where: { businessId: membership.businessId, branchId: branch.id, active: true }, orderBy: [{ isDefault: "desc" }, { id: "asc" }] })
//     ?? await db.warehouse.findFirstOrThrow({ where: { businessId: membership.businessId, branchId: branch.id }, orderBy: { id: "asc" } });
//   return { userId, businessId: membership.businessId, business: membership.business, member: membership, perms, branchId: branch.id, warehouseId: warehouse.id };
// });

// /** Current user's active business (cookie `biz`, validated against memberships), branch (bound branch, else cookie `branch`, else default) and warehouse. Throws AppError: UNAUTHENTICATED, NO_BUSINESS, TWOFA_REQUIRED, "FORBIDDEN: <perm>". */
// export async function getRequestContext(perm?: string) {
//   const cookieStore = await cookies();
//   const context = await loadContext(cookieStore.get("biz")?.value, cookieStore.get("branch")?.value);
//   if (perm && !context.perms.has(perm)) throw new AppError("FORBIDDEN: " + perm);
//   // console.log(context)
//   return context;
// }
