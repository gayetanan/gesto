// import { Prisma } from "../generated/prisma/client";
// import { ALL_PERMISSIONS } from "./rbac";

// type PermissionClient = Pick<Prisma.TransactionClient, "permission">;

// /**
//  * Seed katalòg global pèmisyon yo (tab Permission) apati lis ALL_PERMISSIONS nan rbac.ts.
//  * Kouri l ak `npm run db:permissions` apre chak fwa ou ajoute yon modil oswa yon aksyon.
//  * Idanpotan: yon sèl INSERT … ON CONFLICT DO NOTHING. Li pa janm efase anyen;
//  * li sèlman rapòte kòd ki nan baz la men ki pa nan kòd la ankò (obsolete).
//  */
// export async function seedPermissionCatalog(client: PermissionClient) {
//   const result = await client.permission.createMany({ data: ALL_PERMISSIONS.map(code => ({ code })), skipDuplicates: true });
//   const known = new Set<string>(ALL_PERMISSIONS);
//   const obsolete = (await client.permission.findMany({ select: { code: true } })).map(permission => permission.code).filter(code => !known.has(code));
//   return { added: result.count, total: ALL_PERMISSIONS.length, obsolete };
// }

// /**
//  * Retounen ID pèmisyon yo pou kòd yo mande a (kòd → id).
//  * Si youn manke nan katalòg la, li voye yon erè klè: sa vle di seed pèmisyon an pa t kouri.
//  */
// export async function requirePermissionIds(client: PermissionClient, codes: readonly string[]) {
//   const wanted = [...new Set(codes)];
//   const rows = await client.permission.findMany({ where: { code: { in: wanted } }, select: { id: true, code: true } });
//   const idByCode = new Map(rows.map(permission => [permission.code, permission.id]));
//   const missing = wanted.filter(code => !idByCode.has(code));
//   if (missing.length) throw new Error(`Permission catalog is out of date (${missing.length} missing, e.g. ${missing.slice(0, 3).join(", ")}) – run "npm run db:permissions"`);
//   return idByCode;
// }
