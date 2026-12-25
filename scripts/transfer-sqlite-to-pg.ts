// One-time data migration: legacy SQLite (Phase A baseline) → PostgreSQL.
//
// Usage:
//   npm run db:transfer [-- <path-to-sqlite>] [--dry-run]
//
// - Reads the legacy SQLite file directly (node:sqlite, no extra deps).
// - Transforms stringly-typed JSON columns into real values, SQLite 0/1 into
//   booleans, and epoch/ISO values into Dates.
// - Upserts every row by id, so the transfer is idempotent (safe to re-run).
// - Bootstraps the version ledger: every site that already has a spec gets a
//   version 1 (BUILD, label "migrated") so pre-migration state is recoverable.
// - `--dry-run` reports schema/JSON problems without writing anything — run it
//   on a COPY of the production database first (roadmap risk mitigation).
//
/* eslint-disable no-console */

import { Prisma } from "../src/generated/prisma/client";
import { createPgClient } from "../src/lib/pg-client";
const db = createPgClient();
import { DatabaseSync } from "node:sqlite";
import { existsSync, statSync } from "node:fs";
import path from "node:path";

const args = process.argv.slice(2).filter((a) => a !== "--");
const dryRun = args.includes("--dry-run");
const sqlitePath = path.resolve(args.find((a) => !a.startsWith("--")) ?? "prisma/dev.db");

if (!existsSync(sqlitePath)) {
  console.error(`[transfer] SQLite file not found: ${sqlitePath}`);
  process.exit(1);
}

const asJson = (v: unknown) => v as Prisma.InputJsonValue;

type ColType = "json" | "jsonNullable" | "date" | "bool" | "string";

type TableSpec = {
  sqlite: string; // physical SQLite table name
  model: string; // Prisma model accessor
  cols: Record<string, ColType>;
};

const TABLES: TableSpec[] = [
  { sqlite: "User", model: "user", cols: { suspended: "bool", createdAt: "date" } },
  { sqlite: "Plan", model: "plan", cols: { featuresJson: "json", active: "bool" } },
  { sqlite: "Subscription", model: "subscription", cols: { currentPeriodEnd: "date", createdAt: "date" } },
  {
    sqlite: "Site",
    model: "site",
    cols: { published: "bool", specJson: "jsonNullable", intakeJson: "jsonNullable", createdAt: "date", updatedAt: "date" },
  },
  {
    sqlite: "BuildJob",
    model: "buildJob",
    cols: { phasesJson: "json", resultJson: "jsonNullable", logJson: "json", createdAt: "date", updatedAt: "date" },
  },
  { sqlite: "AiCall", model: "aiCall", cols: { createdAt: "date" } },
  { sqlite: "Upload", model: "upload", cols: { createdAt: "date" } },
  { sqlite: "Setting", model: "setting", cols: { mockPayment: "bool", updatedAt: "date" } },
  { sqlite: "Payment", model: "payment", cols: { createdAt: "date" } },
  { sqlite: "Showcase", model: "showcase", cols: { specJson: "json", featured: "bool", createdAt: "date" } },
  { sqlite: "Message", model: "message", cols: { createdAt: "date" } },
  {
    sqlite: "SupportTicket",
    model: "supportTicket",
    cols: { contextJson: "jsonNullable", createdAt: "date", updatedAt: "date" },
  },
  { sqlite: "ChangePlan", model: "changePlan", cols: { diffJson: "json", createdAt: "date" } },
];

type Warning = { table: string; id: string; problem: string };
const warnings: Warning[] = [];

function parseJsonColumn(table: string, id: string, col: string, raw: unknown, nullable: boolean): unknown {
  if (raw === null || raw === undefined) return nullable ? Prisma.DbNull : null;
  if (typeof raw !== "string") return raw; // already a value
  try {
    return JSON.parse(raw);
  } catch {
    warnings.push({ table, id, problem: `invalid JSON in ${col}` });
    return nullable ? Prisma.DbNull : null;
  }
}

// Prisma's SQLite connector stores DateTime as TEXT ("2026-01-02 03:04:05.678
// +00:00"); epoch-ms numbers and ISO strings are also tolerated.
function toDate(raw: unknown): Date | null {
  if (typeof raw === "number") {
    const d = new Date(raw);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof raw === "string") {
    let d = new Date(raw.includes("T") ? raw : raw.replace(" ", "T"));
    if (!Number.isNaN(d.getTime())) return d;
    const asNum = Number(raw);
    if (!Number.isNaN(asNum)) {
      d = new Date(asNum);
      if (!Number.isNaN(d.getTime())) return d;
    }
    const m = raw.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/);
    if (m) {
      d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6])));
      if (!Number.isNaN(d.getTime())) return d;
    }
  }
  return null;
}

async function main() {
  console.log(`[transfer] source: ${sqlitePath} (${statSync(sqlitePath).size} bytes)${dryRun ? " — DRY RUN" : ""}`);
  const sqlite = new DatabaseSync(sqlitePath, { readOnly: true });

  for (const spec of TABLES) {
    let rows: Record<string, unknown>[];
    try {
      rows = sqlite.prepare(`SELECT * FROM "${spec.sqlite}"`).all() as Record<string, unknown>[];
    } catch {
      warnings.push({ table: spec.sqlite, id: "-", problem: "table missing in source (skipped)" });
      continue;
    }

    let written = 0;
    for (const row of rows) {
      const id = String(row.id);
      const data: Record<string, unknown> = {};
      // Copy every column; the cols map only marks special transforms. Unlisted
      // columns (strings/ints — emails, names, token counts, …) pass through.
      for (const [col, raw] of Object.entries(row)) {
        const type: ColType | undefined = spec.cols[col];
        switch (type) {
          case "json":
            data[col] = parseJsonColumn(spec.sqlite, id, col, raw, false);
            break;
          case "jsonNullable":
            data[col] = parseJsonColumn(spec.sqlite, id, col, raw, true);
            break;
          case "bool":
            data[col] = raw === null ? null : Boolean(raw);
            break;
          case "date": {
            if (raw === null || raw === undefined) {
              data[col] = new Date();
            } else {
              const parsed = toDate(raw);
              if (parsed) {
                data[col] = parsed;
              } else {
                warnings.push({ table: spec.sqlite, id, problem: `unparsable date in ${col}` });
                data[col] = new Date();
              }
            }
            break;
          }
          default:
            data[col] = raw;
        }
      }

      if (dryRun) continue;
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await (db as any)[spec.model].upsert({ where: { id }, update: data, create: data });
        written += 1;
      } catch (e) {
        warnings.push({ table: spec.sqlite, id, problem: e instanceof Error ? e.message : String(e) });
      }
    }
    console.log(`[transfer] ${spec.sqlite}: ${rows.length} row(s)${dryRun ? " inspected" : ` → ${written} written`}`);
  }
  sqlite.close();

  if (dryRun) {
    console.log("[transfer] dry run complete — nothing was written.");
  } else {
    // Bootstrap the version ledger for migrated sites (v1 = their current spec).
    const sites = await db.site.findMany({ select: { id: true, specJson: true, versions: { take: 1 } } });
    let bootstrapped = 0;
    for (const site of sites) {
      if (!site.specJson || site.versions.length > 0) continue;
      await db.siteVersion.create({
        data: {
          siteId: site.id,
          versionNo: 1,
          spec: asJson(site.specJson),
          source: "BUILD",
          label: "migrated",
        },
      });
      bootstrapped += 1;
    }
    console.log(`[transfer] version ledger: ${bootstrapped} site(s) bootstrapped with v1`);
  }

  if (warnings.length > 0) {
    console.warn(`[transfer] ${warnings.length} warning(s):`);
    for (const w of warnings) console.warn(`  - ${w.table}/${w.id}: ${w.problem}`);
    process.exitCode = 2;
  } else {
    console.log("[transfer] done without warnings.");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
