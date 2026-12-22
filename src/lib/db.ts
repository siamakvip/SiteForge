import { PrismaClient } from "@prisma/client";

// Guard: this sandbox exports DATABASE_URL for the parent project
// (/home/z/my-project). SiteForge must always use its own SQLite file, so
// override any foreign absolute URL. A relative "file:./dev.db" resolves
// against the schema location (prisma/dev.db).
if (process.env.DATABASE_URL && /my-project\/db\//.test(process.env.DATABASE_URL)) {
  process.env.DATABASE_URL = "file:./dev.db";
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
