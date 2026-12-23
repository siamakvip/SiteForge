import { PrismaClient } from "@prisma/client";

// Guard: this sandbox exports DATABASE_URL for the parent project
// (/home/z/my-project — a SQLite file URL). SiteForge runs on its own
// PostgreSQL instance (see scripts/db-up.sh), so any foreign or file-based
// URL is replaced with the local dev default before the client is created.
if (!process.env.DATABASE_URL || process.env.DATABASE_URL.startsWith("file:")) {
  process.env.DATABASE_URL = "postgresql://siteforge@127.0.0.1:5433/siteforge";
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
