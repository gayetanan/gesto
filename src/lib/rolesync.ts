// import { db } from "./db";
// import { DEFAULT_ROLES } from "./rbac";
// const done = new Set<string>();
// /** Ajoute nan wòl sistèm antrepriz ki EGZISTE deja nouvo pèmisyon ki nan katalòg la (apre `npm run db:permissions`). Pa janm retire anyen; pa kreye pèmisyon. Idanpotan, kache pa pwosesis. */
// export async function syncSystemRoles(businessId: string) {
//   if (done.has(businessId)) return;

//   for (const role of await db.role.findMany({ where: { businessId, system: true }, include: { permissions: { include: { permission: true } } } })) {

//     const want = DEFAULT_ROLES[role.name]; if (!want) continue;

//     const have = new Set(role.permissions.map(permission => permission.permission.code)), missing = want.filter(code => !have.has(code)); if (!missing.length) continue;
//     const ids = await db.permission.findMany({ where: { code: { in: missing } } });
//     if (ids.length < missing.length) console.warn(`[rolesync] ${missing.length - ids.length} permission(s) not in catalog yet – run "npm run db:permissions"`);
//     if (!ids.length) continue;
//     await db.rolePermission.createMany({ data: ids.map(permission => ({ roleId: role.id, permissionId: permission.id })), skipDuplicates: true });
//   }
//   done.add(businessId);
// }
