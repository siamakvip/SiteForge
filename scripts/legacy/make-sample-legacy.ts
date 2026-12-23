/* eslint-disable no-console */
// Creates a small, faithful legacy SQLite database (stringly-typed JSON
// columns, 0/1 booleans, Prisma-style date strings) for testing
// scripts/transfer-sqlite-to-pg.ts — using raw SQL via node:sqlite, so no
// client regeneration dance is needed.
//
// Usage:
//   DATABASE_URL="file:/tmp/legacy-test/sample.db" \
//     npx prisma db push --schema scripts/legacy/legacy-schema.sqlite.prisma --skip-generate
//   npx tsx scripts/legacy/make-sample-legacy.ts /tmp/legacy-test/sample.db

import { DatabaseSync } from "node:sqlite";
import { existsSync } from "node:fs";
import crypto from "node:crypto";

const file = process.argv[2] ?? "/tmp/legacy-test/sample.db";
if (!existsSync(file)) {
  console.error(`[make-sample-legacy] db file not found: ${file} — run prisma db push first (see header comment)`);
  process.exit(1);
}

// Prisma's SQLite connector stores DateTime as TEXT in this shape.
const d = (offsetMs = 0) =>
  new Date(Date.now() + offsetMs).toISOString().replace("T", " ").replace("Z", " +00:00");

const sqlite = new DatabaseSync(file);

sqlite.prepare(
  `INSERT INTO "User" ("id","email","passwordHash","name","role","locale","suspended","createdAt") VALUES (?,?,?,?,?,?,?,?)`
).run("legacy-user-1", "legacy@siteforge.dev", crypto.randomBytes(28).toString("hex"), "Legacy User", "USER", "en", 0, d(-86400000));

sqlite.prepare(
  `INSERT INTO "Plan" ("id","name","slug","priceUsd","agentTokenQuota","sitesLimit","featuresJson","active") VALUES (?,?,?,?,?,?,?,?)`
).run("legacy-plan-starter", "Starter", "starter", 1900, 300000, 3, JSON.stringify(["feat.subdomain", "feat.customDomain"]), 1);

sqlite.prepare(
  `INSERT INTO "Subscription" ("id","userId","planId","status","currentPeriodEnd","createdAt") VALUES (?,?,?,?,?,?)`
).run("legacy-sub-1", "legacy-user-1", "legacy-plan-starter", "ACTIVE", d(86400000), d(-86400000));

sqlite.prepare(`INSERT INTO "Setting" ("id","updatedAt") VALUES (?,?)`).run("system", d());

const spec = (title: string) =>
  JSON.stringify({
    version: 1,
    locale: "en",
    brand: {
      name: title,
      tagline: "Sample",
      logoText: "SB",
      colors: { primary: "#6366F1", secondary: "#22D3EE", bg: "#0C0C14", surface: "#14141F", text: "#ECECF1", muted: "#9CA3AF" },
      font: "modern",
      theme: "dark",
    },
    nav: [{ label: "Home", pageSlug: "home" }],
    pages: [
      {
        slug: "home",
        title: "Home",
        sections: [{ id: "home-hero", type: "hero", props: { title: `Welcome to ${title}`, subtitle: "Built before Phase 0" } }],
      },
    ],
    footer: { columns: [], copyright: `© 2026 ${title}` },
  });

sqlite.prepare(
  `INSERT INTO "Showcase" ("id","title","slug","description","coverGradient","tags","locale","specJson","featured","createdAt") VALUES (?,?,?,?,?,?,?,?,?,?)`
).run(
  "legacy-showcase-1",
  "Legacy Sample",
  "legacy-sample",
  "Created on the old schema",
  "linear-gradient(135deg,#111827,#22D3EE)",
  "Legacy",
  "en",
  spec("Legacy Sample"),
  0,
  d()
);

sqlite.prepare(
  `INSERT INTO "Site" ("id","ownerId","name","slug","status","domainMode","customDomain","published","previewToken","specJson","intakeJson","createdAt","updatedAt") VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`
).run(
  "legacy-site-1",
  "legacy-user-1",
  "Legacy Site",
  "legacy-site",
  "READY",
  "SUBDOMAIN",
  null,
  1,
  "legacy-preview-token-1",
  spec("Legacy Site"),
  JSON.stringify({ siteName: "Legacy Site", businessType: "cafe", description: "old", audience: "all", pages: ["home"], domainMode: "SUBDOMAIN" }),
  d(-7200000),
  d(-3600000)
);

sqlite.prepare(
  `INSERT INTO "BuildJob" ("id","siteId","type","status","phasesJson","resultJson","logJson","createdAt","updatedAt") VALUES (?,?,?,?,?,?,?,?,?)`
).run(
  "legacy-job-1",
  "legacy-site-1",
  "BUILD",
  "DONE",
  JSON.stringify([
    { key: "analyze", label: "Understanding requirements", status: "DONE" },
    { key: "assemble", label: "Assembling pages", status: "DONE" },
  ]),
  JSON.stringify({ pages: 1, sections: 1, durationMs: 4321 }),
  JSON.stringify([{ ts: new Date().toISOString(), phase: "pipeline", msg: "Build completed" }]),
  d(-3600000),
  d(-3300000)
);

sqlite.prepare(
  `INSERT INTO "ChangePlan" ("id","siteId","summary","diffJson","status","createdAt") VALUES (?,?,?,?,?,?)`
).run(
  "legacy-plan-1",
  "legacy-site-1",
  "Change hero text",
  JSON.stringify({
    summary: "Change hero text",
    ops: [{ type: "rewriteSectionText", params: { pageSlug: "home", sectionId: "home-hero", title: "New title from chat" } }],
  }),
  "APPLIED",
  d(-1800000)
);

sqlite.prepare(`INSERT INTO "Message" ("id","siteId","role","content","createdAt") VALUES (?,?,?,?,?)`)
  .run("legacy-msg-1", "legacy-site-1", "user", "make the hero better", d(-1800000));
sqlite.prepare(`INSERT INTO "Message" ("id","siteId","role","content","createdAt") VALUES (?,?,?,?,?)`)
  .run("legacy-msg-2", "legacy-site-1", "assistant", "Change hero text", d(-1700000));

sqlite.prepare(
  `INSERT INTO "SupportTicket" ("id","userId","siteId","buildJobId","subject","message","status","contextJson","createdAt","updatedAt") VALUES (?,?,?,?,?,?,?,?,?,?)`
).run(
  "legacy-ticket-1",
  "legacy-user-1",
  "legacy-site-1",
  null,
  "Legacy ticket",
  "",
  "OPEN",
  JSON.stringify({ ai: { configured: false, model: null }, note: "from old schema" }),
  d(),
  d()
);

sqlite.prepare(
  `INSERT INTO "AiCall" ("id","userId","siteId","purpose","model","provider","inputTokens","outputTokens","createdAt") VALUES (?,?,?,?,?,?,?,?,?)`
).run("legacy-aicall-1", "legacy-user-1", "legacy-site-1", "build", "mock", "mock", 120, 340, d(-3600000));

sqlite.close();
console.log(`[make-sample-legacy] wrote sample legacy data to ${file}`);
