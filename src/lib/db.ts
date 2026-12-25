import { createPgAdapter } from "@/lib/pg-client";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db = globalForPrisma.prisma ?? new PrismaClient({ adapter: createPgAdapter() });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
