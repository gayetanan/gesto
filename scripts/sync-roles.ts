import "dotenv/config";
import { db } from "../src/lib/db";
import { syncSystemRoles } from "../src/lib/rolesync";
(async () => { for (const business of await db.business.findMany({ select: { id: true } })) await syncSystemRoles(business.id); console.log("system roles synced"); await db.$disconnect(); })();
