import "dotenv/config";
import { db } from "../src/lib/db";
import { seedPermissionCatalog } from "../src/lib/permissions";
import { syncSystemRoles } from "../src/lib/rolesync";

/**
 * `npm run db:permissions` — kouri l apre chak nouvo modil/aksyon nan rbac.ts.
 * 1) Ajoute nouvo kòd yo nan katalòg global Permission.
 * 2) Bay wòl sistèm tout antrepriz ki egziste deja nouvo pèmisyon yo (Admin resevwa tout).
 */
(async () => {
  const { added, total, obsolete } = await seedPermissionCatalog(db);
  console.log(`permissions: ${added} added, ${total} defined in code`);
  if (obsolete.length) console.warn(`permissions in DB but no longer in code (not deleted): ${obsolete.join(", ")}`);
  const businesses = await db.business.findMany({ select: { id: true } });
  for (const business of businesses) await syncSystemRoles(business.id);
  console.log(`system roles synced for ${businesses.length} business(es)`);
  await db.$disconnect();
})().catch(async error => { console.error(error); await db.$disconnect(); process.exit(1); });
