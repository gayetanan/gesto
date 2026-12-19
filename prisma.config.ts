import "dotenv/config";
import { defineConfig } from "prisma/config";
// CLI (db push / migrate) uses the DIRECT connection; the app runtime uses DATABASE_URL via the pg adapter.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  datasource: { url: process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? "postgresql://user:pass@localhost:5432/db" },
});
