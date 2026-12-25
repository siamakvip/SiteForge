// SiteForge — data-safe schema sync (deploy step 7/10, also standalone).
//
// WHY THIS EXISTS
//   `prisma db push` is all-or-nothing: when the live database contains
//   objects the current schema no longer defines (legacy columns/tables left
//   by an older deployment), push reports potential data loss and refuses —
//   even when the schema changes THEMSELVES are purely additive (e.g. adding
//   Showcase.kind). On the Plesk server that dead-locked step 7/10: the new
//   columns were never applied, the app kept running on the old schema and
//   every Showcase query failed with P2022 "column does not exist".
//
// STRATEGY (additive-only, never destructive)
//   1. Run `prisma db push` first. In sync → no-op. Additive → applied. Done.
//   2. If push refuses on data loss, diff the live database against the
//      schema (`prisma migrate diff`, read-only) and apply ONLY the
//      non-destructive statements (CREATE / ADD COLUMN with the schema's own
//      types + defaults / CREATE INDEX...). Destructive statements (DROP ...)
//      are printed but NEVER executed — existing tables, columns and rows
//      are left untouched.
//   3. Re-diff: any remaining drift must be destructive-only (legacy
//      leftovers we intentionally keep). Then verify through the SAME
//      Prisma Client the app uses — this is the P2022 gate: if the client
//      cannot read Showcase (incl. the `kind` column), the deploy must stop
//      here, not at the first page view.
//
// SAFETY
//   - No --accept-data-loss, no --force-reset, no drops, no data deletion.
//   - All SQL comes from prisma migrate diff of the committed schema — types,
//     defaults and nullability are Prisma's own, never guessed.
//   - Credentials are redacted in every printed line.
//
// USAGE
//   Deploy (step 7/10):  tsx scripts/db-sync.ts
//   Standalone:          DATABASE_URL=... ./node_modules/.bin/tsx scripts/db-sync.ts
//
// Full log is written to tmp/last-db-sync.log for post-mortem.

import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const APP_DIR = path.resolve(SCRIPT_DIR, "..");
const PRISMA = path.join(APP_DIR, "node_modules", ".bin", "prisma");
const SCHEMA = path.join(APP_DIR, "prisma", "schema.prisma");
const LOG_FILE = path.join(APP_DIR, "tmp", "last-db-sync.log");

const LOG: string[] = [];
function out(line = "") {
  console.log(line);
  LOG.push(line);
}
const redact = (s: string) =>
  s.replace(/(postgres(ql)?:\/\/)[^@\s]+@/g, "$1***@");

function runPrisma(
  args: string[],
  input?: string,
): { code: number; stdout: string; stderr: string } {
  const r = spawnSync(PRISMA, args, {
    cwd: APP_DIR,
    encoding: "utf8",
    input,
  });
  return {
    code: r.status ?? 1,
    stdout: r.stdout ?? "",
    stderr: r.stderr ?? "",
  };
}

// Split a Prisma-generated SQL script into single statements. Quote-aware
// ('' escapes) and keeps the leading "-- Comment" lines attached to the
// statement they describe.
function splitStatements(sql: string): string[] {
  const stmts: string[] = [];
  let cur = "";
  let inStr = false;
  let inLineComment = false;
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i]!;
    if (inLineComment) {
      cur += ch;
      if (ch === "\n") inLineComment = false;
      continue;
    }
    if (!inStr && ch === "-" && sql[i + 1] === "-") {
      inLineComment = true;
      cur += ch;
      continue;
    }
    if (ch === "'") {
      if (inStr && sql[i + 1] === "'") {
        cur += "''";
        i++;
        continue;
      }
      inStr = !inStr;
      cur += ch;
      continue;
    }
    if (!inStr && ch === ";") {
      if (cur.trim()) stmts.push(cur.trim());
      cur = "";
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) stmts.push(cur.trim());
  // Drop blank / comment-only fragments.
  return stmts.filter((s) =>
    /[a-zA-Z]/.test(s.replace(/--[^\n]*\n?/g, "").trim()),
  );
}

// Anything that removes schema objects or rows. NEVER executed by this
// script — only reported.
const DESTRUCTIVE =
  /\b(DROP\s+(TABLE|SCHEMA|COLUMN|INDEX|CONSTRAINT|SEQUENCE|TYPE|VIEW|FUNCTION|PRIMARY\s+KEY|FOREIGN\s+KEY|DEFAULT|NOT\s+NULL)|TRUNCATE|DELETE\s+FROM)\b/i;

function dbTarget(): string {
  try {
    const u = new URL(process.env.DATABASE_URL!);
    return `${u.hostname}${u.port ? ":" + u.port : ""}${u.pathname}`;
  } catch {
    return "(unparsable DATABASE_URL)";
  }
}

interface Diff {
  safe: string[];
  destructive: string[];
}

function diffLiveToSchema(): { sql: string; statements: Diff; raw: string } {
  // Prisma 7: --from-config-datasource introspects the live database at the
  // prisma.config.ts datasource URL; --to-schema is the committed schema.
  const r = runPrisma([
    "migrate",
    "diff",
    "--from-config-datasource",
    "--to-schema",
    SCHEMA,
    "--script",
  ]);
  if (r.code !== 0) {
    out(redact(r.stdout + r.stderr));
    throw new Error("prisma migrate diff failed — see output above.");
  }
  const sql = r.stdout;
  const statements = splitStatements(sql);
  return {
    sql,
    raw: sql,
    statements: {
      safe: statements.filter((s) => !DESTRUCTIVE.test(s)),
      destructive: statements.filter((s) => DESTRUCTIVE.test(s)),
    },
  };
}

async function verify(): Promise<void> {
  // Import through the same paths the app uses (src/lib/pg-client →
  // @/generated/prisma/client). If THIS fails, the app would fail too —
  // that is exactly the P2022 class of error we gate against.
  const { createPgAdapter } = await import("../src/lib/pg-client");
  const { PrismaClient } = await import("../src/generated/prisma/client");
  const prisma = new PrismaClient({ adapter: createPgAdapter() });
  try {
    const cols = (await prisma.$queryRawUnsafe<{ column_name: string[] }>(
      `SELECT column_name FROM information_schema.columns ` +
        `WHERE table_schema = 'public' AND table_name = 'Showcase' ` +
        `ORDER BY ordinal_position`,
    )) as unknown as { column_name: string }[];
    const names = cols.map((c) => c.column_name);
    const count = await prisma.showcase.count();
    const kindOk = names.includes("kind");
    out(
      `-- verify: Showcase columns [${names.join(", ")}]`,
    );
    out(
      `-- verify: column 'kind' ${kindOk ? "PRESENT ✓" : "MISSING ✗"} — rows: ${count} (existing data preserved)`,
    );
    if (!kindOk) throw new Error("Showcase.kind still missing after sync.");
  } finally {
    await prisma.$disconnect();
  }
}

async function main(): Promise<number> {
  out("== db-sync: data-safe schema sync (additive-only, never destructive)");
  const v = runPrisma(["-v"]);
  for (const l of redact(v.stdout + v.stderr).split("\n")) {
    if (/prisma\s+:|@prisma\/client\s+:|Schema Engine|Query Compiler/.test(l))
      out(`-- versions: ${l.trim()}`);
  }
  if (!process.env.DATABASE_URL) {
    out("!! DATABASE_URL is not set — cannot sync. Export it and re-run.");
    return 1;
  }
  out(`-- target db: ${dbTarget()} (credentials redacted)`);

  // ---- 1) plain db push: in-sync → no-op, additive → applied --------------
  out("-- step 1: prisma db push (safe sync — refuses destructive changes)");
  const push = runPrisma(["db", "push", "--schema", SCHEMA]);
  for (const l of redact(push.stdout + push.stderr).split("\n")) out(l);
  if (push.code === 0) {
    await verify();
    out("== db-sync: OK (database already matched the schema)");
    return 0;
  }

  // ---- 2) push refused — data loss? → additive-only fallback --------------
  const dataLoss =
    /data loss/i.test(push.stdout + push.stderr) ||
    /--accept-data-loss/i.test(push.stdout + push.stderr);
  if (!dataLoss) {
    out(
      "!! db push failed for a NON-data-loss reason — the real Prisma error " +
        "is printed above (also saved to tmp/last-db-sync.log). " +
        "Fix the cause and re-run: bash scripts/deploy.sh",
    );
    return 1;
  }

  out(
    "-- db push refused: live database has objects the current schema no " +
      "longer defines (legacy leftovers from an older deployment). " +
      "Falling back to ADDITIVE-ONLY sync:",
  );
  const d1 = diffLiveToSchema();
  const { safe, destructive } = d1.statements;
  out(
    `-- diff: ${safe.length} safe statement(s) to apply, ` +
      `${destructive.length} destructive statement(s) to SKIP`,
  );

  if (safe.length > 0) {
    out("-- applying safe statements (single transaction):");
    for (const s of safe) out(`   + ${s.replace(/\s+/g, " ").slice(0, 200)}`);
    // Prisma 7: db execute reads the datasource URL from prisma.config.ts —
    // there is no --schema flag (that is why deploy.sh exports DATABASE_URL).
    // splitStatements strips each statement's trailing ';' — re-attach it so
    // BEGIN/.../COMMIT stay separate statements in the single script.
    const script =
      "BEGIN;\n" +
      safe.map((s) => (s.endsWith(";") ? s : s + ";")).join("\n") +
      "\nCOMMIT;";
    const exec = runPrisma(["db", "execute", "--stdin"], script);
    if (exec.code !== 0) {
      out(redact(exec.stdout + exec.stderr));
      out(
        "!! applying the safe statements failed — the real database error is " +
          "above. Nothing destructive was attempted; existing data is intact.",
      );
      return 1;
    }
    out("-- safe statements applied ✓");
  }

  if (destructive.length > 0) {
    out("-- NOT applied — would delete data (left untouched on purpose):");
    for (const s of destructive)
      out(`   - ${s.replace(/\s+/g, " ").slice(0, 200)}`);
    out(
      "   note: the app never reads these legacy objects; they stay in the " +
        "database until you delete them explicitly and consciously.",
    );
  }

  // ---- 3) post-check: remaining drift must be destructive-only ------------
  const d2 = diffLiveToSchema();
  const remaining = [
    ...d2.statements.safe,
    ...d2.statements.destructive,
  ];
  const stillSafe = d2.statements.safe;
  if (stillSafe.length > 0) {
    out(
      "!! non-destructive drift remains after the additive pass — " +
        "unexpected; re-run db-sync:",
    );
    for (const s of stillSafe) out(`   ? ${s.replace(/\s+/g, " ").slice(0, 200)}`);
    return 1;
  }
  if (remaining.length === 0) {
    out("-- post-check: database fully matches the schema ✓");
  } else {
    out(
      `-- post-check: ${d2.statements.destructive.length} destructive ` +
        `leftover(s) intentionally kept (legacy objects, no data deleted)`,
    );
  }

  // ---- 4) verify through the app's own Prisma Client (P2022 gate) ---------
  await verify();
  out("== db-sync: OK (schema synced additively, data preserved)");
  return 0;
}

main()
  .then((code) => {
    try {
      mkdirSync(path.join(APP_DIR, "tmp"), { recursive: true });
      writeFileSync(LOG_FILE, LOG.join("\n") + "\n");
    } catch {
      /* log write is best-effort */
    }
    process.exit(code);
  })
  .catch((err) => {
    out(`!! db-sync failed: ${err instanceof Error ? err.message : err}`);
    try {
      mkdirSync(path.join(APP_DIR, "tmp"), { recursive: true });
      writeFileSync(LOG_FILE, LOG.join("\n") + "\n");
    } catch {
      /* best-effort */
    }
    process.exit(1);
  });
