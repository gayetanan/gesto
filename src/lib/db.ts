import { PrismaClient } from "../generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

/**
 * Timeout yo enpòtan: san yo, si rezo a tonbe oswa baz done a pa reponn, pg ap tann pou toutan
 * (connectionTimeoutMillis = 0 pa defo) epi paj la/aksyon an pa janm fini.
 * Ak timeout yo, query a echwe vit → errorHandler retounen `errDbUnavailable` bay kliyan an.
 */
const createPrismaClient = () =>
  new PrismaClient({
    adapter: new PrismaPg({
      connectionString: process.env.DATABASE_URL,
      connectionTimeoutMillis: 10_000, // tan maksimòm pou louvri yon koneksyon
      query_timeout: 30_000,           // tan maksimòm kliyan an ap tann yon repons
      statement_timeout: 30_000,       // Postgres anile query a li menm apre 30s
      idleTimeoutMillis: 30_000,
    }),
  });

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
export const db = globalForPrisma.prisma ?? createPrismaClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
