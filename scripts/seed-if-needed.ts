/* eslint-disable no-console */
// Conditional seed runner — deploy.sh step 8/10.
//
// Runs prisma/seed.ts ONLY when the database is actually uninitialized
// (no admin user or no plans). The seed logic itself lives in prisma/seed.ts
// and is untouched — this wrapper only decides whether it is needed, and it
// refuses to run against anything but PostgreSQL (production rule).
//
// Usage (from the app root): node_modules/.bin/tsx scripts/seed-if-needed.ts
import { readFileSync } from "node:fs";
import { createPgClient } from "../src/lib/pg-client";

/** Minimal .env reader — DATABASE_URL only, no eval, no value echoing. */
function readDatabaseUrlFromEnvFile(): string | null {
  let text: string;
  try {
    text = readFileSync(".env", "utf8");
  } catch {
    return null;
  }
  const matches = [...text.matchAll(/^[ \t]*(?:export[ \t]+)?DATABASE_URL=(.*)$/gm)];
  if (matches.length !== 1) return null; // zero or duplicate definitions → refuse
  let value = matches[0][1].trim();
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1);
  }
  return value.replace(/\r$/, "") || null;
}

function loadDatabaseUrl(): string {
  const fromProcess = process.env.DATABASE_URL?.trim();
  const url = fromProcess || readDatabaseUrlFromEnvFile();
  if (!url) {
    console.error("seed-if-needed: DATABASE_URL not found (environment or single .env line).");
    process.exit(1);
  }
  return url;
}

const databaseUrl = loadDatabaseUrl();
if (!/^postgres(ql)?:\/\//.test(databaseUrl)) {
  console.error(
    "seed-if-needed: refusing to run — DATABASE_URL is not PostgreSQL (production is PostgreSQL-only)."
  );
  process.exit(1);
}
// Make sure the Prisma Client resolves the URL even when only .env defines it.
process.env.DATABASE_URL ??= databaseUrl;

async function main() {
  const db = createPgClient();
  try {
    // Showcase Factory rows (kind:"template") are shipped with later releases;
    // an already-initialized DB must still pick them up — otherwise the public
    // /showcase grid stays stuck on the legacy community rows only.
    // 0.19.1: the six pre-Factory placeholder rows (nova-analytics …) must be
    // removed from already-initialized databases too — seed.ts deleteMany's
    // them, so their presence forces a seed run even when everything else is
    // initialized.
    const legacySlugs = [
      "nova-analytics",
      "ember-coffee",
      "pulse-fitness",
      "atlas-studio",
      "lumen-portfolio",
      "orbit-startup",
    ];
    const [admins, plans, factoryShowcases, legacyShowcases] = await Promise.all([
      db.user.count({ where: { role: "ADMIN" } }),
      db.plan.count(),
      db.showcase.count({ where: { kind: "template" } }),
      db.showcase.count({ where: { slug: { in: legacySlugs } } }),
    ]);

    if (admins > 0 && plans > 0 && factoryShowcases > 0 && legacyShowcases === 0) {
      console.log(
        `seed: database already initialized (admin users: ${admins}, plans: ${plans}, showcase rows: ${factoryShowcases}) — skipped`
      );
      return;
    }

    console.log(
      `seed: database needs initialization or showcase update (admin users: ${admins}, plans: ${plans}, showcase factory rows: ${factoryShowcases}, legacy rows: ${legacyShowcases}) — running prisma/seed.ts`
    );
    // prisma/seed.ts executes main() at module load and disconnects its own
    // client. It is idempotent (upserts; existing users are never modified).
    await import("../prisma/seed");
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error("seed-if-needed failed:", e instanceof Error ? e.message : e);
  process.exit(1);
});
