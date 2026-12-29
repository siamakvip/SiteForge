// Static-engine build pipeline (ENGINE-PIVOT P2).
//
// Runs instead of the legacy spec pipeline when the site's blueprint says
// engine === "static": the build agent writes REAL HTML/CSS per page
// (ai-gateway gatewayStaticDesign/gatewayStaticPage), the platform sanitizes
// everything, assembles a SiteBundle and commits it through the SAME
// append-only version ledger as specs (SiteVersion.bundle + Site.bundleJson).
//
// Phases: analyze → design → pages → sanitize → assemble.
// Media (roadmap V2): the image pipeline runs IN PARALLEL with design+pages;
// pages reference image slots via opaque sf-media:slot: refs, which are
// resolved to real asset URLs (or stripped to their gradient) after both
// finish. Existing READY assets (logo, uploads) are also passed to the agent.

import { db } from "@/lib/db";
import { log } from "@/lib/logger";
import type { BuildPhase } from "@/modules/ai-gateway/config";
import { sanitizeSpec, type SiteSpec } from "@/modules/ai-gateway/spec";
import { stampBrandLogo } from "@/modules/builder/brand-assets";
import {
  gatewayStaticDesign,
  gatewayStaticPage,
  type StaticMediaRef,
} from "@/modules/ai-gateway";
import { sanitizeBlueprint, type SiteBlueprint } from "@/modules/ai-gateway/blueprint";
import { assembleBundle, bundleBytes, type SiteBundle } from "@/modules/bundle/contract";
import { sanitizeStaticCss, sanitizeStaticHtml } from "@/modules/bundle/sanitize";
import { runImagePipeline, type MediaStats } from "@/modules/media/pipeline";
import { scanImageSlots, type ImageSlot } from "@/modules/media/slots";
import { resolveSlotRefsInHtml, slotRefOf, type StaticSlotRefInfo } from "@/modules/media/slot-refs";
import { amendVersionBundle, commitSpec } from "./versioning";
import { verifyBundleVersion } from "@/modules/verify/pipeline";
import { repairHints } from "@/modules/verify/gate";
import { cssHintsForPages, lintSite, slopRepairHints } from "@/modules/bundle/sloplint";
import type { BuildJob as BuildJobRow } from "@/generated/prisma/client";

export const STATIC_BUILD_PHASES: { key: string; label: string }[] = [
  { key: "analyze", label: "Reading the blueprint" },
  { key: "design", label: "Designing the stylesheet" },
  { key: "pages", label: "Agent writes pages (real HTML/CSS)" },
  { key: "sanitize", label: "Sanitizing the bundle" },
  { key: "assemble", label: "Assembling the bundle" },
  { key: "verify", label: "VERIFY gate (headless @ 360/768/1440)" },
];

/** Slop-lint summary stored in resultJson (visual-quality layer). */
function slopLintResult(lint: ReturnType<typeof lintSite>, polishRounds: number) {
  return {
    findings: lint.total,
    cssFindings: lint.css.length,
    pageFindings: lint.total - lint.css.length,
    flaggedPages: Object.keys(lint.pages),
    polishRounds,
  };
}

export type BuildLogEntry = { ts: string; phase: string; msg: string };

function readPhases(job: { phasesJson: unknown }): BuildPhase[] {
  return Array.isArray(job.phasesJson) && job.phasesJson.length > 0
    ? (job.phasesJson as BuildPhase[])
    : STATIC_BUILD_PHASES.map((p) => ({ ...p, status: "PENDING" as const }));
}

function readLog(job: { logJson: unknown }): BuildLogEntry[] {
  return Array.isArray(job.logJson) ? (job.logJson as BuildLogEntry[]) : [];
}

/**
 * Execute a claimed BUILD/REVISION job for a static-engine site. Thrown
 * errors propagate to the queue (retry policy) / failJob (terminal state).
 */
export async function executeStaticBuildJob(job: BuildJobRow, rawBlueprint: unknown): Promise<void> {
  const jobId = job.id;
  const siteId = job.siteId;
  const startedAt = Date.now();
  const stamp = (phase: string, msg: string) =>
    ({ ts: new Date().toISOString(), phase, msg } satisfies BuildLogEntry);

  const blueprint: SiteBlueprint | null = sanitizeBlueprint(rawBlueprint);
  if (!blueprint || blueprint.engine !== "static") throw new Error("SITE_HAS_NO_STATIC_BLUEPRINT");

  const site = await db.site.findUnique({ where: { id: siteId } });
  if (!site) throw new Error("Site not found");
  const userId = site.ownerId;
  const spec: SiteSpec | null = sanitizeSpec(site.specJson);
  if (!spec) throw new Error("SITE_HAS_NO_SPEC");
  // Brand logo (brief step 4): materialize + stamp before any agent call so
  // the header renders the real logo and the agent sees it in brand JSON.
  await stampBrandLogo(siteId, userId, spec);

  await db.buildJob.update({ where: { id: jobId }, data: { status: "RUNNING" } });
  const phases: BuildPhase[] = STATIC_BUILD_PHASES.map((p) => ({ ...p, status: "PENDING" as const }));
  const logCache: BuildLogEntry[] = readLog(await db.buildJob.findUniqueOrThrow({ where: { id: jobId } }));

  logCache.push(stamp("pipeline", `Static build started for site "${site.name}" (${site.slug})`));
  await db.buildJob.update({ where: { id: jobId }, data: { logJson: logCache.slice(-200) } });

  // Phase 1: analyze — blueprint coverage + content source stats.
  phases[0].status = "RUNNING";
  logCache.push(
    stamp("analyze", `Blueprint: engine=${blueprint.engine}, ${blueprint.pages.length} pages, ${blueprint.widgets.length} widget slots, brief ${blueprint.brief.length} chars`)
  );
  const specSections = spec.pages.reduce((a, p) => a + p.sections.length, 0);
  logCache.push(stamp("analyze", `Content source: spec has ${spec.pages.length} pages / ${specSections} sections`));
  phases[0].status = "DONE";
  await db.buildJob.update({ where: { id: jobId }, data: { phasesJson: phases, logJson: logCache.slice(-200) } });

  // Media the agent may reference (existing READY assets only — no image
  // generation in the static pipeline yet).
  const mediaAssets = await db.mediaAsset.findMany({
    where: { siteId, status: "READY" },
    select: { id: true, alt: true },
    orderBy: { createdAt: "asc" },
    take: 24,
  });
  const media: StaticMediaRef[] = mediaAssets.map((m) => ({ url: `/api/media/${m.id}`, alt: m.alt }));
  if (media.length) logCache.push(stamp("analyze", `${media.length} READY media assets passed to the agent`));

  // Roadmap V2 — image slots + the PARALLEL image pipeline. Pages reference
  // slots via opaque sf-media:slot: refs; the pipeline (never throws, cache
  // + budget aware) fills the assets while design+pages are being generated.
  const slots: ImageSlot[] = scanImageSlots(spec);
  const slotInfos: StaticSlotRefInfo[] = slots.map((s) => ({ ref: slotRefOf(s.key), alt: s.alt, aspect: s.aspect.label }));
  const slotInfosByPage = new Map<string, StaticSlotRefInfo[]>();
  for (let i = 0; i < slots.length; i++) {
    const list = slotInfosByPage.get(slots[i].pageSlug) ?? [];
    list.push(slotInfos[i]);
    slotInfosByPage.set(slots[i].pageSlug, list);
  }
  const pipelinePromise: Promise<MediaStats> = runImagePipeline(siteId, spec, async (phase, msg) => {
    logCache.push(stamp(phase, msg));
    await db.buildJob.update({ where: { id: jobId }, data: { logJson: logCache.slice(-200) } });
  });
  if (slots.length) {
    logCache.push(stamp("analyze", `${slots.length} image slots declared (${slots.filter((s) => s.strategy === "ai-gen").length} ai-gen, ${slots.filter((s) => s.strategy === "svg").length} svg) — pipeline running in parallel with the agents`));
  }
  await db.buildJob.update({ where: { id: jobId }, data: { logJson: logCache.slice(-200) } });

  // Phase 2: design — one shared stylesheet (mock: token CSS; real: model CSS).
  phases[1].status = "RUNNING";
  logCache.push(stamp("design", "Generating the shared stylesheet (AI gateway)"));
  await db.buildJob.update({ where: { id: jobId }, data: { phasesJson: phases, logJson: logCache.slice(-200) } });
  const design = await gatewayStaticDesign(userId, siteId, blueprint, spec, media, jobId);
  logCache.push(
    stamp(
      "design",
      `Stylesheet ready — provider=${design.provider}, ${design.css.length} bytes${design.fallback ? " (deterministic fallback)" : ""}`
    )
  );
  phases[1].status = "DONE";
  await db.buildJob.update({ where: { id: jobId }, data: { phasesJson: phases, logJson: logCache.slice(-200) } });

  // Phase 3: pages — one agent document per blueprint page (bounded parallelism).
  phases[2].status = "RUNNING";
  logCache.push(stamp("pages", `Writing ${blueprint.pages.length} page documents`));
  await db.buildJob.update({ where: { id: jobId }, data: { phasesJson: phases, logJson: logCache.slice(-200) } });
  const pageHtml: Record<string, string> = {};
  let generated = 0;
  let fallbacks = 0;
  let cursor = 0;
  const concurrency = Math.min(3, Math.max(1, blueprint.pages.length));
  const worker = async () => {
    while (cursor < blueprint.pages.length) {
      const pg = blueprint.pages[cursor++];
      const res = await gatewayStaticPage(userId, siteId, blueprint, spec, pg.path, design, media, undefined, jobId,
        slotInfosByPage.get(pg.path) ?? []
      );
      pageHtml[pg.path] = res.html;
      if (res.fallback) {
        fallbacks += 1;
        logCache.push(stamp("pages", `page "${pg.path}" — deterministic fallback used`));
      } else {
        generated += 1;
        logCache.push(stamp("pages", `page "${pg.path}" — agent document (${res.html.length} bytes)`));
      }
      await db.buildJob.update({ where: { id: jobId }, data: { logJson: logCache.slice(-200) } });
    }
  };
  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  phases[2].status = "DONE";
  await db.buildJob.update({ where: { id: jobId }, data: { phasesJson: phases } });

  // Join the parallel image pipeline, then resolve the pages' slot refs:
  // READY assets → /api/media/<id>, unresolved → <img> removed (gradient).
  const mediaStats = await pipelinePromise;
  const readyBySlotKey = new Map<string, string>();
  const readyAssets = await db.mediaAsset.findMany({
    where: { siteId, status: "READY", slotKey: { in: slots.map((s) => s.key) } },
    select: { slotKey: true, id: true },
  });
  for (const a of readyAssets) readyBySlotKey.set(a.slotKey, `/api/media/${a.id}`);
  for (const slug of Object.keys(pageHtml)) {
    pageHtml[slug] = resolveSlotRefsInHtml(pageHtml[slug], (key) => readyBySlotKey.get(key) ?? null);
  }
  if (slots.length) {
    logCache.push(
      stamp("images", `Image phase joined after pages — ${mediaStats.generated} generated (${mediaStats.aiGenerated} ai-gen, ${mediaStats.svgGenerated} svg), ${mediaStats.reused} reused, ${mediaStats.failed} failed, ${mediaStats.deferred} deferred`)
    );
    await db.buildJob.update({ where: { id: jobId }, data: { logJson: logCache.slice(-200) } });
  }

  // Phase 4: sanitize — defense in depth (the gateway already sanitized each
  // part; re-run idempotently so nothing can bypass the strip list).
  phases[3].status = "RUNNING";
  for (const slug of Object.keys(pageHtml)) {
    pageHtml[slug] = sanitizeStaticHtml(pageHtml[slug]);
  }
  const css = sanitizeStaticCss(design.css);
  const js = design.js;
  logCache.push(stamp("sanitize", "External scripts/styles/images/iframes/base stripped; inline JS allowed"));

  // DESIGN POLISH (visual-quality layer) — static slop lint of the stylesheet
  // + every page (the machine-checkable half of the prompt's DESIGN FLOOR).
  // Flagged pages get ONE bounded regeneration round through the same
  // repair-issues channel as the VERIFY gate; findings never block by
  // themselves (the VERIFY gate stays the blocking authority) — remaining
  // ones are recorded in the result, never hidden.
  let slopLint = lintSite(css, pageHtml);
  let polishRounds = 0;
  if (slopLint.total > 0) {
    logCache.push(
      stamp("polish", `slop lint: ${slopLint.total} finding(s) (css ${slopLint.css.length}, pages ${slopLint.flaggedPages.length}) — one bounded polish round`)
    );
    await db.buildJob.update({ where: { id: jobId }, data: { logJson: logCache.slice(-200) } });
    const cssHints = cssHintsForPages(slopLint.css);
    for (const slug of slopLint.flaggedPages) {
      const hints = [...slopRepairHints(slopLint.pages[slug] ?? []), ...cssHints];
      const res = await gatewayStaticPage(
        userId, siteId, blueprint, spec, slug, design, media,
        undefined, jobId, slotInfosByPage.get(slug) ?? [], hints
      );
      pageHtml[slug] = sanitizeStaticHtml(res.html);
    }
    polishRounds = slopLint.flaggedPages.length > 0 ? 1 : 0;
    slopLint = lintSite(css, pageHtml);
    logCache.push(
      stamp("polish", `polish round done — ${slopLint.total} finding(s) remain (recorded, non-blocking)`)
    );
    await db.buildJob.update({ where: { id: jobId }, data: { logJson: logCache.slice(-200) } });
  }
  phases[3].status = "DONE";
  await db.buildJob.update({ where: { id: jobId }, data: { phasesJson: phases, logJson: logCache.slice(-200) } });

  // Phase 5: assemble — SiteBundle manifest + version commit (append-only).
  phases[4].status = "RUNNING";
  logCache.push(stamp("assemble", "Assembling bundle and committing version"));
  await db.buildJob.update({ where: { id: jobId }, data: { phasesJson: phases, logJson: logCache.slice(-200) } });

  const bundle: SiteBundle | null = assembleBundle({
    engine: "static",
    pages: blueprint.pages.map((p) => p.path),
    home: blueprint.pages[0]?.path ?? "home",
    pageHtml,
    css,
    js,
    buildJobId: jobId,
  });
  if (!bundle) throw new Error("BUNDLE_ASSEMBLE_FAILED");

  const existingVersions = await db.siteVersion.count({ where: { siteId } });
  // Management essentials: discard silently when the site was soft-deleted
  // while this job was in flight (same contract as the legacy pipeline).
  const siteNow = await db.site.findUnique({ where: { id: siteId }, select: { status: true } });
  if (siteNow?.status === "DELETED") {
    logCache.push(stamp("pipeline", "Site was deleted during the build — result discarded"));
    await db.buildJob.update({
      where: { id: jobId },
      data: {
        status: "DONE",
        phasesJson: phases,
        logJson: logCache.slice(-200),
        resultJson: { discarded: "SITE_DELETED", durationMs: Date.now() - startedAt },
      },
    });
    return;
  }
  const committed = await commitSpec(siteId, spec, existingVersions > 0 ? "REBUILD" : "BUILD", {
    label: "static build",
    buildJobId: jobId,
    bundle,
    also: { status: "READY" },
  });

  logCache.push(
    stamp("assemble", `Bundle committed as v${committed.versionNo}: ${bundle.files.length} files, ${bundleBytes(bundle)} bytes, contentHash ${bundle.contentHash.slice(0, 12)}…`)
  );

  // ---- Phase 6: VERIFY gate (ENGINE-PIVOT P4) — headless render of every
  // page at 360/768/1440. FAILED pages go back to the agent with a structured
  // report (max 2 repair rounds); still failing → transparent FAILED build
  // whose bundle version can NEVER publish (publish-service gate).
  phases[5].status = "RUNNING";
  logCache.push(stamp("verify", "VERIFY gate: rendering every page headless at 360/768/1440 (console/requests/overflow/axe)"));
  await db.buildJob.update({ where: { id: jobId }, data: { phasesJson: phases, logJson: logCache.slice(-200) } });

  const verifySiteCtx = { id: siteId, ownerId: userId, slug: site.slug, previewToken: site.previewToken };
  let verify = await verifyBundleVersion({
    site: verifySiteCtx,
    versionNo: committed.versionNo,
    bundleEngine: "static",
    bundlePages: bundle.pages,
    jobId,
  });
  logCache.push(stamp("verify", verify.summary));
  await db.buildJob.update({ where: { id: jobId }, data: { logJson: logCache.slice(-200) } });

  let repairRounds = 0;
  while (verify.status === "FAILED" && repairRounds < 2) {
    repairRounds += 1;
    const hints = repairHints(verify.report);
    const slugs = Object.keys(hints);
    logCache.push(stamp("verify", `repair round ${repairRounds}/2 — regenerating pages with the structured report: ${slugs.join(", ")}`));
    await db.buildJob.update({ where: { id: jobId }, data: { logJson: logCache.slice(-200) } });
    for (const slug of slugs) {
      const res = await gatewayStaticPage(userId, siteId, blueprint, spec, slug, design, media, hints[slug], jobId,
        slotInfosByPage.get(slug) ?? []
      );
      pageHtml[slug] = sanitizeStaticHtml(res.html);
    }
    const rebuilt = assembleBundle({
      engine: "static",
      pages: blueprint.pages.map((p) => p.path),
      home: blueprint.pages[0]?.path ?? "home",
      pageHtml,
      css,
      js,
      buildJobId: jobId,
    });
    if (!rebuilt) throw new Error("BUNDLE_ASSEMBLE_FAILED");
    // One build job = one ledger entry: the repaired bundle REPLACES the
    // version created by THIS job (pipeline internals — append-only is the
    // owner-visible history, see versioning.ts).
    await amendVersionBundle(siteId, committed.versionNo, rebuilt);
    logCache.push(stamp("verify", `repaired bundle re-committed (${rebuilt.files.length} files) — re-rendering headless`));
    verify = await verifyBundleVersion({
      site: verifySiteCtx,
      versionNo: committed.versionNo,
      bundleEngine: "static",
      bundlePages: rebuilt.pages,
      jobId,
    });
    logCache.push(stamp("verify", verify.summary));
    await db.buildJob.update({ where: { id: jobId }, data: { logJson: logCache.slice(-200) } });
  }

  if (verify.status === "FAILED") {
    // Transparent FAILED: the ledger keeps the (failing) bundle so the owner
    // can inspect it, the publish gate refuses it, and the report names every
    // problem for the next agent run.
    phases[5].status = "FAILED";
    logCache.push(stamp("pipeline", `VERIFY gate rejected the bundle after ${repairRounds} repair round(s) — publishing is BLOCKED`));
    await db.buildJob.update({
      where: { id: jobId },
      data: {
        status: "FAILED",
        phasesJson: phases,
        logJson: logCache.slice(-200),
        resultJson: {
          engine: "static",
          pages: blueprint.pages.length,
          files: bundle.files.length,
          bytes: bundleBytes(bundle),
          contentHash: bundle.contentHash,
          provider: generated > 0 ? "model" : "mock",
          agentPages: generated,
          fallbackPages: fallbacks,
          verify: {
            status: "FAILED",
            repairRounds,
            counts: verify.report.counts,
            failedPages: verify.report.pages.filter((p) => !p.ok).map((p) => p.slug),
          },
          slopLint: slopLintResult(slopLint, polishRounds),
          durationMs: Date.now() - startedAt,
        },
      },
    });
    log.warn("static-runner", "verify gate rejected the bundle", { siteId, jobId, repairRounds });
    return;
  }
  phases[5].status = "DONE";
  if (verify.status === "SKIPPED") {
    logCache.push(stamp("verify", "gate skipped (headless browser unavailable here) — the version is marked SKIPPED and stays publishable"));
  } else {
    logCache.push(stamp("verify", "VERIFY gate passed — the bundle is publishable"));
  }

  logCache.push(
    stamp("pipeline", `Static build completed: ${bundle.files.length} files, ${bundleBytes(bundle)} bytes`)
  );
  await db.buildJob.update({
    where: { id: jobId },
    data: {
      status: "DONE",
      phasesJson: phases,
      logJson: logCache.slice(-200),
      resultJson: {
        engine: "static",
        pages: blueprint.pages.length,
        files: bundle.files.length,
        bytes: bundleBytes(bundle),
        contentHash: bundle.contentHash,
        provider: generated > 0 ? "model" : "mock",
        agentPages: generated,
        fallbackPages: fallbacks,
        verify: { status: verify.status, repairRounds },
        slopLint: slopLintResult(slopLint, polishRounds),
        durationMs: Date.now() - startedAt,
      },
    },
  });
  log.info("static-runner", "static build done", { siteId, jobId, files: bundle.files.length, verify: verify.status });
}
