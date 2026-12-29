// React-engine build pipeline (ENGINE-PIVOT P5).
//
// Runs when the site's blueprint says engine === "react": the build agent
// writes REAL React TSX per page (ai-gateway gatewayReactPage), the platform
// esbuild-compiles + server-renders them (react-compile.ts), sanitizes the
// prerendered documents and commits a SiteBundle with the SAME shape as the
// static engine — pages/<slug>.html + assets/styles.css + assets/<slug>.js —
// so serving, preview, publish, rollback and widget injection all work
// unchanged, and the VERIFY gate (P4) checks it exactly like a static site.
//
// Phases: analyze → design → pages → compile → sanitize → assemble → verify.

import { db } from "@/lib/db";
import { log } from "@/lib/logger";
import type { BuildPhase } from "@/modules/ai-gateway/config";
import { sanitizeSpec, type SiteSpec } from "@/modules/ai-gateway/spec";
import { stampBrandLogo } from "@/modules/builder/brand-assets";
import { gatewayReactPage, gatewayStaticDesign, type StaticMediaRef } from "@/modules/ai-gateway";
import { mockReactPage } from "@/modules/ai-gateway/mock/generate-react-pages";
import { sanitizeBlueprint, type SiteBlueprint } from "@/modules/ai-gateway/blueprint";
import { assembleBundle, bundleBytes, type SiteBundle } from "@/modules/bundle/contract";
import { sanitizeStaticCss, sanitizeStaticHtml } from "@/modules/bundle/sanitize";
import { runImagePipeline, type MediaStats } from "@/modules/media/pipeline";
import { compileReactSite, type CompiledReactPage, type ReactPageSource } from "./react-compile";
import { amendVersionBundle, commitSpec } from "./versioning";
import { verifyBundleVersion } from "@/modules/verify/pipeline";
import { repairHints } from "@/modules/verify/gate";
import { cssHintsForPages, lintSite, slopRepairHints, type SloplintReport } from "@/modules/bundle/sloplint";
import { localeDir } from "@/i18n/locales";
import type { BuildJob as BuildJobRow } from "@/generated/prisma/client";

export const REACT_BUILD_PHASES: { key: string; label: string }[] = [
  { key: "analyze", label: "Reading the blueprint" },
  { key: "design", label: "Designing the stylesheet" },
  { key: "pages", label: "Agent writes pages (React TSX)" },
  { key: "compile", label: "Compiling + prerendering (esbuild)" },
  { key: "sanitize", label: "Sanitizing the bundle" },
  { key: "assemble", label: "Assembling the bundle" },
  { key: "verify", label: "VERIFY gate (headless @ 360/768/1440)" },
];

export type BuildLogEntry = { ts: string; phase: string; msg: string };

/** Slop-lint summary stored in resultJson (visual-quality layer). */
function slopLintResult(lint: SloplintReport, polishRounds: number) {
  return {
    findings: lint.total,
    cssFindings: lint.css.length,
    pageFindings: lint.total - lint.css.length,
    flaggedPages: Object.keys(lint.pages),
    polishRounds,
  };
}

function stamp(phase: string, msg: string): BuildLogEntry {
  return { ts: new Date().toISOString(), phase, msg };
}

const MAX_REPAIR_ROUNDS = 2;

/**
 * Execute a claimed BUILD/REVISION job for a react-engine site. Thrown errors
 * propagate to the queue (retry policy) / failJob (terminal state).
 */
export async function executeReactBuildJob(job: BuildJobRow, rawBlueprint: unknown): Promise<void> {
  const jobId = job.id;
  const siteId = job.siteId;
  const startedAt = Date.now();

  const blueprint: SiteBlueprint | null = sanitizeBlueprint(rawBlueprint);
  if (!blueprint || blueprint.engine !== "react") throw new Error("SITE_HAS_NO_REACT_BLUEPRINT");

  const site = await db.site.findUnique({ where: { id: siteId } });
  if (!site) throw new Error("Site not found");
  const userId = site.ownerId;
  const spec: SiteSpec | null = sanitizeSpec(site.specJson);
  if (!spec) throw new Error("SITE_HAS_NO_SPEC");
  // Brand logo (brief step 4): materialize + stamp before any agent call so
  // the header renders the real logo and the agent sees it in brand JSON.
  await stampBrandLogo(siteId, userId, spec);

  await db.buildJob.update({ where: { id: jobId }, data: { status: "RUNNING" } });
  const phases: BuildPhase[] = REACT_BUILD_PHASES.map((p) => ({ ...p, status: "PENDING" as const }));
  const logCache: BuildLogEntry[] = Array.isArray(job.logJson) ? (job.logJson as BuildLogEntry[]) : [];

  logCache.push(stamp("pipeline", `React build started for site "${site.name}" (${site.slug})`));
  await db.buildJob.update({ where: { id: jobId }, data: { logJson: logCache.slice(-200) } });

  // ---- Phase 1: analyze -------------------------------------------------------
  phases[0].status = "RUNNING";
  logCache.push(
    stamp("analyze", `Blueprint: engine=${blueprint.engine}, ${blueprint.pages.length} pages, ${blueprint.widgets.length} widget slots`)
  );
  phases[0].status = "DONE";
  await db.buildJob.update({ where: { id: jobId }, data: { phasesJson: phases, logJson: logCache.slice(-200) } });

  const mediaAssets = await db.mediaAsset.findMany({
    where: { siteId, status: "READY" },
    select: { id: true, alt: true },
    orderBy: { createdAt: "asc" },
    take: 24,
  });
  const media: StaticMediaRef[] = mediaAssets.map((m) => ({ url: `/api/media/${m.id}`, alt: m.alt }));

  // ---- Phase 2: design (shared stylesheet — same contract as the static engine)
  phases[1].status = "RUNNING";
  logCache.push(stamp("design", "Generating the shared stylesheet (AI gateway)"));
  await db.buildJob.update({ where: { id: jobId }, data: { phasesJson: phases, logJson: logCache.slice(-200) } });
  const design = await gatewayStaticDesign(userId, siteId, blueprint, spec, media, jobId);
  logCache.push(stamp("design", `Stylesheet ready — provider=${design.provider}, ${design.css.length} bytes`));
  phases[1].status = "DONE";
  await db.buildJob.update({ where: { id: jobId }, data: { phasesJson: phases, logJson: logCache.slice(-200) } });

  // Roadmap V2 — launch the image pipeline IN PARALLEL with the page agents.
  // The pipeline writes sf-media:<id> refs into the spec's image props; the
  // compiled pages embed them (SfImage renders them, gradient on failure).
  // Joined before compile so the prerendered HTML carries real asset refs.
  const pipelinePromise: Promise<MediaStats> = runImagePipeline(siteId, spec, async (phase, msg) => {
    logCache.push(stamp(phase, msg));
    await db.buildJob.update({ where: { id: jobId }, data: { logJson: logCache.slice(-200) } });
  });

  // ---- Phase 3: pages — one TSX module per blueprint page ---------------------
  phases[2].status = "RUNNING";
  logCache.push(stamp("pages", `Writing ${blueprint.pages.length} React page modules`));
  await db.buildJob.update({ where: { id: jobId }, data: { phasesJson: phases, logJson: logCache.slice(-200) } });

  const tsxBySlug: Record<string, string> = {};
  let generated = 0;
  let fallbacks = 0;
  {
    let cursor = 0;
    const concurrency = Math.min(3, Math.max(1, blueprint.pages.length));
    const worker = async () => {
      while (cursor < blueprint.pages.length) {
        const pg = blueprint.pages[cursor++];
        const res = await gatewayReactPage(userId, siteId, blueprint, spec, pg.path, design, undefined, jobId);
        tsxBySlug[pg.path] = res.tsx;
        if (res.fallback) {
          fallbacks += 1;
          logCache.push(stamp("pages", `page "${pg.path}" — deterministic fallback module`));
        } else {
          generated += 1;
          logCache.push(stamp("pages", `page "${pg.path}" — agent module (${res.tsx.length} bytes)`));
        }
        await db.buildJob.update({ where: { id: jobId }, data: { logJson: logCache.slice(-200) } });
      }
    };
    await Promise.all(Array.from({ length: concurrency }, () => worker()));
  }
  phases[2].status = "DONE";
  await db.buildJob.update({ where: { id: jobId }, data: { phasesJson: phases } });

  // Join the parallel image pipeline BEFORE compile: the prerender pass reads
  // the spec's (now ref-filled) image props. The pipeline never throws.
  const mediaStats = await pipelinePromise;
  logCache.push(
    stamp("images", `Image pipeline joined — ${mediaStats.slots} slots: ${mediaStats.generated} generated (${mediaStats.aiGenerated} ai-gen, ${mediaStats.svgGenerated} svg), ${mediaStats.reused} reused, ${mediaStats.failed} failed, ${mediaStats.deferred} deferred`)
  );
  await db.buildJob.update({ where: { id: jobId }, data: { logJson: logCache.slice(-200) } });

  const dir = localeDir(blueprint.locale) === "rtl" ? "rtl" : "ltr";
  const sourcesFor = (slugs: string[]): ReactPageSource[] =>
    slugs.map((slug) => {
      const pg = blueprint.pages.find((p) => p.path === slug);
      return {
        slug,
        title: pg?.seo?.title ?? pg?.title ?? slug,
        description: pg?.seo?.description ?? undefined,
        tsx: tsxBySlug[slug],
      };
    });

  // ---- Phase 4: compile + prerender (esbuild sandbox) --------------------------
  phases[3].status = "RUNNING";
  logCache.push(stamp("compile", "esbuild: SSR prerender + hydration bundles per page"));
  await db.buildJob.update({ where: { id: jobId }, data: { phasesJson: phases, logJson: logCache.slice(-200) } });

  let compiled = await compileReactSite({
    jobId,
    pages: sourcesFor(blueprint.pages.map((p) => p.path)),
    dir,
    lang: blueprint.locale,
  });
  let compileFallbacks = 0;
  {
    // One compile-error repair round per failing page, then the deterministic
    // mock module (which always compiles) — never a silent drop.
    const failed = Object.keys(compiled.errors);
    if (failed.length) {
      logCache.push(stamp("compile", `compile errors on: ${failed.join(", ")} — repair round with the esbuild report`));
      await db.buildJob.update({ where: { id: jobId }, data: { logJson: logCache.slice(-200) } });
      for (const slug of failed) {
        const fixed = await gatewayReactPage(userId, siteId, blueprint, spec, slug, design, compiled.errors[slug], jobId);
        tsxBySlug[slug] = fixed.tsx;
      }
      const retry = await compileReactSite({ jobId, pages: sourcesFor(failed), dir, lang: blueprint.locale });
      const stillFailed = Object.keys(retry.errors);
      if (stillFailed.length) {
        logCache.push(stamp("compile", `still failing after repair: ${stillFailed.join(", ")} — deterministic fallback modules`));
        compileFallbacks = stillFailed.length;
        for (const slug of stillFailed) {
          tsxBySlug[slug] = mockReactPage(blueprint, spec, slug);
        }
        const third = await compileReactSite({ jobId, pages: sourcesFor(stillFailed), dir, lang: blueprint.locale });
        compiled = {
          pages: [...compiled.pages, ...retry.pages, ...third.pages],
          errors: {},
        };
      } else {
        compiled = { pages: [...compiled.pages, ...retry.pages], errors: {} };
      }
    }
  }
  const bySlug = new Map<string, CompiledReactPage>(compiled.pages.map((p) => [p.slug, p]));
  const missing = blueprint.pages.filter((p) => !bySlug.has(p.path));
  if (missing.length > 0) throw new Error("REACT_COMPILE_MISSING_PAGES");
  logCache.push(
    stamp("compile", `compiled ${compiled.pages.length}/${blueprint.pages.length} pages${compileFallbacks ? ` (${compileFallbacks} deterministic fallbacks)` : ""}`)
  );
  phases[3].status = "DONE";
  await db.buildJob.update({ where: { id: jobId }, data: { phasesJson: phases, logJson: logCache.slice(-200) } });

  // ---- Phase 5: sanitize (same defense in depth as statics) -------------------
  phases[4].status = "RUNNING";
  const pageHtml: Record<string, string> = {};
  for (const page of compiled.pages) {
    pageHtml[page.slug] = sanitizeStaticHtml(page.html);
  }
  const pageCss = compiled.pages.map((p) => p.css).filter((c) => c.trim()).join("\n");
  let css = sanitizeStaticCss(`${design.css}\n${pageCss}`);
  logCache.push(stamp("sanitize", "External scripts/styles/images/iframes/base stripped; inline JS allowed"));
  phases[4].status = "DONE";
  await db.buildJob.update({ where: { id: jobId }, data: { phasesJson: phases, logJson: logCache.slice(-200) } });

  // ---- DESIGN POLISH (visual-quality layer) -----------------------------------
  // Same slop lint as the static engine: flagged pages get ONE bounded
  // regeneration + recompile round; a polished module that fails to compile
  // keeps the pre-polish build (never trade a working page for a broken one).
  // Findings are recorded, never blocking (the VERIFY gate decides).
  let slopLint = lintSite(css, pageHtml);
  let polishRounds = 0;
  if (slopLint.total > 0) {
    logCache.push(
      stamp("polish", `slop lint: ${slopLint.total} finding(s) (css ${slopLint.css.length}, pages ${slopLint.flaggedPages.length}) — one bounded polish round`)
    );
    await db.buildJob.update({ where: { id: jobId }, data: { logJson: logCache.slice(-200) } });
    const cssHints = cssHintsForPages(slopLint.css);
    const flagged = slopLint.flaggedPages;
    const previousTsx = new Map<string, string>();
    const polishedSlugs: string[] = [];
    for (const slug of flagged) {
      const hints = [...slopRepairHints(slopLint.pages[slug] ?? []), ...cssHints];
      previousTsx.set(slug, tsxBySlug[slug]);
      const res = await gatewayReactPage(userId, siteId, blueprint, spec, slug, design, undefined, jobId, hints);
      tsxBySlug[slug] = res.tsx;
      polishedSlugs.push(slug);
    }
    if (polishedSlugs.length > 0) {
      polishRounds = 1;
      const recompiled = await compileReactSite({ jobId, pages: sourcesFor(polishedSlugs), dir, lang: blueprint.locale });
      const broken = new Set(Object.keys(recompiled.errors));
      for (const slug of polishedSlugs) {
        const page = recompiled.pages.find((p) => p.slug === slug);
        if (page && !broken.has(slug)) {
          bySlug.set(slug, page);
          pageHtml[slug] = sanitizeStaticHtml(page.html);
        } else {
          // Polished module does not compile → keep the pre-polish build.
          tsxBySlug[slug] = previousTsx.get(slug) ?? tsxBySlug[slug];
          logCache.push(stamp("polish", `page "${slug}" — polished module failed to compile; keeping the pre-polish build`));
        }
      }
      css = sanitizeStaticCss(`${design.css}\n${[...bySlug.values()].map((p) => p.css).filter((c) => c.trim()).join("\n")}`);
    }
    slopLint = lintSite(css, pageHtml);
    logCache.push(
      stamp("polish", `polish round done — ${slopLint.total} finding(s) remain (recorded, non-blocking)`)
    );
    await db.buildJob.update({ where: { id: jobId }, data: { logJson: logCache.slice(-200) } });
  }

  // ---- shared assemble+verify tail (mirrors static-runner) --------------------
  const assemble = (): SiteBundle | null =>
    assembleBundle({
      engine: "react",
      pages: blueprint.pages.map((p) => p.path),
      home: blueprint.pages[0]?.path ?? "home",
      pageHtml,
      css,
      assets: compiled.pages.map((p) => ({ path: `assets/${p.slug}.js`, content: p.js })),
      buildJobId: jobId,
    });

  phases[5].status = "RUNNING";
  logCache.push(stamp("assemble", "Assembling bundle and committing version"));
  await db.buildJob.update({ where: { id: jobId }, data: { phasesJson: phases, logJson: logCache.slice(-200) } });

  const bundle = assemble();
  if (!bundle) throw new Error("BUNDLE_ASSEMBLE_FAILED");

  const existingVersions = await db.siteVersion.count({ where: { siteId } });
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
    label: "react build",
    buildJobId: jobId,
    bundle,
    also: { status: "READY" },
  });
  logCache.push(
    stamp("assemble", `Bundle committed as v${committed.versionNo}: ${bundle.files.length} files, ${bundleBytes(bundle)} bytes`)
  );

  // ---- Phase 7: VERIFY gate (same gate as statics — ENGINE-PIVOT P4) ----------
  phases[6].status = "RUNNING";
  logCache.push(stamp("verify", "VERIFY gate: rendering every page headless at 360/768/1440 (console/requests/overflow/axe)"));
  await db.buildJob.update({ where: { id: jobId }, data: { phasesJson: phases, logJson: logCache.slice(-200) } });

  const verifySiteCtx = { id: siteId, ownerId: userId, slug: site.slug, previewToken: site.previewToken };
  let verify = await verifyBundleVersion({
    site: verifySiteCtx,
    versionNo: committed.versionNo,
    bundleEngine: "react",
    bundlePages: bundle.pages,
    jobId,
  });
  logCache.push(stamp("verify", verify.summary));
  await db.buildJob.update({ where: { id: jobId }, data: { logJson: logCache.slice(-200) } });

  let repairRounds = 0;
  while (verify.status === "FAILED" && repairRounds < MAX_REPAIR_ROUNDS) {
    repairRounds += 1;
    const hints = repairHints(verify.report);
    const slugs = Object.keys(hints);
    logCache.push(stamp("verify", `repair round ${repairRounds}/${MAX_REPAIR_ROUNDS} — regenerating: ${slugs.join(", ")}`));
    await db.buildJob.update({ where: { id: jobId }, data: { logJson: logCache.slice(-200) } });
    for (const slug of slugs) {
      const res = await gatewayReactPage(userId, siteId, blueprint, spec, slug, design, hints[slug], jobId);
      tsxBySlug[slug] = res.tsx;
    }
    const recompiled = await compileReactSite({
      jobId,
      pages: sourcesFor(slugs),
      dir,
      lang: blueprint.locale,
    });
    for (const page of recompiled.pages) {
      bySlug.set(page.slug, page);
      pageHtml[page.slug] = sanitizeStaticHtml(page.html);
    }
    compiled = { pages: [...bySlug.values()], errors: {} };
    css = sanitizeStaticCss(`${design.css}\n${[...bySlug.values()].map((p) => p.css).filter((c) => c.trim()).join("\n")}`);
    const rebuilt = assemble();
    if (!rebuilt) throw new Error("BUNDLE_ASSEMBLE_FAILED");
    await amendVersionBundle(siteId, committed.versionNo, rebuilt);
    logCache.push(stamp("verify", `repaired bundle re-committed (${rebuilt.files.length} files) — re-rendering headless`));
    verify = await verifyBundleVersion({
      site: verifySiteCtx,
      versionNo: committed.versionNo,
      bundleEngine: "react",
      bundlePages: rebuilt.pages,
      jobId,
    });
    logCache.push(stamp("verify", verify.summary));
    await db.buildJob.update({ where: { id: jobId }, data: { logJson: logCache.slice(-200) } });
  }

  if (verify.status === "FAILED") {
    phases[6].status = "FAILED";
    logCache.push(stamp("pipeline", `VERIFY gate rejected the bundle after ${repairRounds} repair round(s) — publishing is BLOCKED`));
    await db.buildJob.update({
      where: { id: jobId },
      data: {
        status: "FAILED",
        phasesJson: phases,
        logJson: logCache.slice(-200),
        resultJson: {
          engine: "react",
          pages: blueprint.pages.length,
          files: bundle.files.length,
          bytes: bundleBytes(bundle),
          contentHash: bundle.contentHash,
          provider: generated > 0 ? "model" : "mock",
          agentPages: generated,
          fallbackPages: fallbacks + compileFallbacks,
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
    log.warn("react-runner", "verify gate rejected the bundle", { siteId, jobId, repairRounds });
    return;
  }
  phases[6].status = "DONE";
  logCache.push(
    stamp(
      "verify",
      verify.status === "SKIPPED"
        ? "gate skipped (headless browser unavailable here) — the version is marked SKIPPED and stays publishable"
        : "VERIFY gate passed — the bundle is publishable"
    )
  );

  logCache.push(stamp("pipeline", `React build completed: ${bundle.files.length} files, ${bundleBytes(bundle)} bytes`));
  await db.buildJob.update({
    where: { id: jobId },
    data: {
      status: "DONE",
      phasesJson: phases,
      logJson: logCache.slice(-200),
      resultJson: {
        engine: "react",
        pages: blueprint.pages.length,
        files: bundle.files.length,
        bytes: bundleBytes(bundle),
        contentHash: bundle.contentHash,
        provider: generated > 0 ? "model" : "mock",
        agentPages: generated,
        fallbackPages: fallbacks + compileFallbacks,
        verify: { status: verify.status, repairRounds },
        slopLint: slopLintResult(slopLint, polishRounds),
        durationMs: Date.now() - startedAt,
      },
    },
  });
  log.info("react-runner", "react build done", { siteId, jobId, files: bundle.files.length, verify: verify.status });
}
