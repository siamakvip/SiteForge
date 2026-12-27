/* eslint-disable no-console */
// Smoke test for the spec versioning service (roadmap Phase 0 — scenario S3
// mechanics, service level). Runs against the dev PostgreSQL instance and
// cleans up after itself:
//
//   npm run smoke:versioning
//
// Covers: BUILD/CHAT_APPLY/REBUILD commits, content dedupe, list order +
// current marker, restore (rollback) with reversibility, VERSION_NOT_FOUND,
// and the Site.specJson ⇄ latest-version invariant at every step.

import { SiteStatus } from "../src/generated/prisma/client";
import { db } from "../src/lib/db";
import { commitSpec, listVersions, restoreVersion } from "../src/modules/builder/versioning";
import { applyOps } from "../src/modules/builder/diff";
import { generateSiteSpec } from "../src/modules/ai-gateway/mock/generate-site-spec";
import { sanitizeSpec, type SiteSpec } from "../src/modules/ai-gateway/spec";

let failed = 0;
function check(label: string, cond: boolean, detail?: string) {
  console.log(`${cond ? "PASS" : "FAIL"} — ${label}${detail ? ` (${detail})` : ""}`);
  if (!cond) failed += 1;
}

async function liveSpec(siteId: string): Promise<SiteSpec | null> {
  const site = await db.site.findUniqueOrThrow({ where: { id: siteId } });
  return sanitizeSpec(site.specJson);
}

async function main() {
  const stamp = Date.now();
  const user = await db.user.create({
    data: { email: `smoke-${stamp}@siteforge.dev`, passwordHash: "x", name: "Versioning Smoke" },
  });
  const baseSpec = sanitizeSpec(generateSiteSpec({
    siteName: "Smoke Site",
    businessType: "cafe",
    description: "versioning smoke",
    audience: "testers",
    pages: ["home", "about"],
    contentLocales: ["en"],
    domainMode: "SUBDOMAIN",
  }));
  if (!baseSpec) throw new Error("mock spec generation failed");

  const site = await db.site.create({
    data: {
      ownerId: user.id,
      name: "Smoke Site",
      slug: `smoke-${stamp}`,
      status: SiteStatus.PLANNING,
    },
  });
  const siteId = site.id;
  const heroTitle = (spec: SiteSpec | null) => spec?.pages[0]?.sections[0]?.props?.title;

  try {
    // 1) Initial commit (BUILD) — v1
    const r1 = await commitSpec(siteId, baseSpec, "BUILD", { label: "plan" });
    check("initial commit → v1", r1.versionNo === 1);
    check("site.specJson mirrors v1", heroTitle(await liveSpec(siteId)) === heroTitle(baseSpec));

    // 2) Simulate a chat apply: op changes the hero title → CHAT_APPLY v2
    const editOp = { type: "rewriteSectionText" as const, params: { pageSlug: "home", title: "Chat edited title" } };
    const applyReport = applyOps(baseSpec, [editOp]);
    check("chat op applied", applyReport.applied === 1 && applyReport.failed.length === 0);
    const r2 = await commitSpec(siteId, applyReport.spec, "CHAT_APPLY", { label: "make hero better" });
    check("chat apply → v2", r2.versionNo === 2);
    check("live spec shows the chat edit", heroTitle(await liveSpec(siteId)) === "Chat edited title");

    // 3) Simulate a rebuild that replaces the spec wholesale → REBUILD v3
    const rebuilt = structuredClone(applyReport.spec) as SiteSpec;
    rebuilt.pages[0].sections[0].props.title = "Rebuilt title";
    const r3 = await commitSpec(siteId, rebuilt, "REBUILD", { label: "build" });
    check("rebuild → v3", r3.versionNo === 3);
    check("live spec shows rebuilt content", heroTitle(await liveSpec(siteId)) === "Rebuilt title");

    // 4) Ledger state
    const l1 = await listVersions(siteId);
    check("3 versions, newest first", l1.versions.length === 3 && l1.versions[0].versionNo === 3);
    check("current marker on v3", l1.currentVersionNo === 3 && l1.versions[0].isCurrent && !l1.versions[2].isCurrent);
    check("sources recorded", l1.versions.map((v) => v.source).join(",") === "REBUILD,CHAT_APPLY,BUILD");

    // 5) Dedupe — committing identical content must not add a row
    const r3again = await commitSpec(siteId, rebuilt, "REBUILD", { label: "build again" });
    const countAfterDedupe = await db.siteVersion.count({ where: { siteId } });
    check("identical commit dedupes", r3again.versionNo === 3 && countAfterDedupe === 3);

    // 6) Restore v2 (the chat edit) — pre-rebuild state comes back
    const restored = await restoreVersion(siteId, 2);
    check("restore appends v4", restored.restoredFrom === 2 && restored.versionNo === 4);
    check("live spec restored to chat edit", heroTitle(await liveSpec(siteId)) === "Chat edited title");
    const afterRestore = await listVersions(siteId);
    check("restore row is MANUAL", afterRestore.versions[0].source === "MANUAL" && afterRestore.versions[0].label === "restore:v2");

    // 7) Rollback of the rollback — restoring v3 is possible, nothing was lost
    const restoredBack = await restoreVersion(siteId, 3);
    check("rollback-of-rollback appends v5", restoredBack.versionNo === 5);
    check("live spec back to rebuilt state", heroTitle(await liveSpec(siteId)) === "Rebuilt title");

    // 8) Missing version → VERSION_NOT_FOUND
    let threw = "";
    try {
      await restoreVersion(siteId, 99);
    } catch (e) {
      threw = e instanceof Error ? e.message : String(e);
    }
    check("restore unknown version throws VERSION_NOT_FOUND", threw === "VERSION_NOT_FOUND", threw);

    // 9) Invariant: latest ledger spec always equals Site.specJson (both raw
    // jsonb reads — jsonb normalizes key order deterministically, so string
    // equality proves identical content).
    const last = await db.siteVersion.findFirstOrThrow({ where: { siteId }, orderBy: { versionNo: "desc" } });
    const siteRow = await db.site.findUniqueOrThrow({ where: { id: siteId } });
    check("invariant: latest version == site.specJson", JSON.stringify(last.spec) === JSON.stringify(siteRow.specJson));
  } finally {
    // Cleanup (SiteVersion cascades with the site).
    await db.site.delete({ where: { id: siteId } }).catch(() => undefined);
    await db.user.delete({ where: { id: user.id } }).catch(() => undefined);
  }

  if (failed > 0) {
    console.log(`\n${failed} check(s) FAILED`);
    process.exit(1);
  }
  console.log("\nVersioning smoke: all checks passed. (S3 mechanics OK)");
}

main()
  .catch(async (e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
