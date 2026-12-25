// Shared PostgreSQL client factory (Prisma 7 driver-adapter path).
// Used by src/lib/db.ts (app singleton) and by standalone scripts
// (seed, reset-admin, transfer, e2e) that need their own instance.
import "dotenv/config"; // standalone scripts read .env; no-op when env is already set
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

// Guard: this sandbox exports DATABASE_URL for the parent project
// (/home/z/my-project — a SQLite file URL). SiteForge runs on its own
// PostgreSQL instance (see scripts/db-up.sh), so any foreign or file-based
// URL is replaced with the local dev default before the client is created.
export function ensureDatabaseUrl(): string {
  if (!process.env.DATABASE_URL || process.env.DATABASE_URL.startsWith("file:")) {
    process.env.DATABASE_URL = "postgresql://siteforge@127.0.0.1:5433/siteforge";
  }
  return process.env.DATABASE_URL;
}

// Prisma 7: the client is Rust-free and connects through a driver adapter
// (@prisma/adapter-pg on top of node-postgres). Pool options keep the
// previous Prisma v6 behavior (5s connect timeout instead of pg's infinite
// wait) so a down database fails fast instead of hanging requests.
export function createPgAdapter(connectionString = ensureDatabaseUrl()): PrismaPg {
  return new PrismaPg({
    connectionString,
    max: 10,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 30000,
  });
}

export function createPgClient(connectionString?: string): PrismaClient {
  return new PrismaClient({ adapter: createPgAdapter(connectionString) });
}
