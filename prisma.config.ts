// Prisma 7 configuration — the single source of truth for the Prisma CLI.
// Replaces the deprecated `package.json#prisma` key (seed command) and the
// schema-local datasource URL handling: since Prisma 7 the CLI no longer
// loads .env by itself, so this file loads it via `dotenv/config` first.
// Application code keeps reading DATABASE_URL from the environment as before
// (Next.js loads .env; deploy.sh validates and exports it).
import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
