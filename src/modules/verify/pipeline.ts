// VERIFY gate — pipeline integration (ENGINE-PIVOT P4).
//
// Bridge between the build runners (static/react) and the headless gate:
// builds the preview targets for a committed bundle, runs the gate, and
// records the outcome on the version row. The publish gate in
// modules/publish reads verifyStatus afterwards.

import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { log } from "@/lib/logger";
import { recordVersionVerify } from "@/modules/builder/versioning";
import { runVerifyGate, type VerifyRunResult, type VerifyTarget } from "./runner";

export function previewTargets(
  site: { ownerId: string; slug: string; previewToken?: string | null },
  bundlePages: string[],
  base = process.env.VERIFY_BASE_URL ?? "http://127.0.0.1:3000"
): VerifyTarget[] {
  const origin = base.replace(/\/+$/, "");
  // The gate renders anonymously — unpublished sites would 404 for it, so the
  // site's own preview token grants access (same ?key= contract as owners).
  const key = site.previewToken ? `?key=${encodeURIComponent(site.previewToken)}` : "";
  return bundlePages.map((slug) => ({
    slug,
    url: `${origin}/preview/${site.ownerId}/${site.slug}/${slug}${key}`,
  }));
}

/**
 * Run the VERIFY gate for a committed bundle version and persist the outcome
 * on that version (verifyJson + verifyStatus — also persisted for SKIPPED so
 * the dashboard can show WHY the gate did not run).
 */
export async function verifyBundleVersion(opts: {
  site: { id: string; ownerId: string; slug: string; previewToken?: string | null };
  versionNo: number;
  bundleEngine: string;
  bundlePages: string[];
  jobId: string;
}): Promise<VerifyRunResult> {
  const targets = previewTargets(opts.site, opts.bundlePages);
  const res = await runVerifyGate({
    engine: opts.bundleEngine,
    targets,
    jobId: opts.jobId,
  });
  if (res.status === "SKIPPED") {
    await recordVersionVerify(opts.site.id, opts.versionNo, "SKIPPED", {
      gateVersion: 1,
      skippedReason: res.reason,
    });
    log.warn("verify", "gate skipped", { siteId: opts.site.id, jobId: opts.jobId, reason: res.reason });
    return res;
  }
  await recordVersionVerify(opts.site.id, opts.versionNo, res.status, res.report);
  log.info("verify", `gate ${res.status}`, {
    siteId: opts.site.id,
    jobId: opts.jobId,
    pages: opts.bundlePages.length,
    durationMs: res.report.durationMs,
  });
  return res;
}

/** The latest committed bundle version of a site (for the publish gate). */
export async function latestBundleVersion(siteId: string) {
  return db.siteVersion.findFirst({
    where: { siteId, bundle: { not: Prisma.DbNull } },
    orderBy: { versionNo: "desc" },
    select: { versionNo: true, verifyStatus: true, verifyJson: true },
  });
}
