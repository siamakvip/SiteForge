// Spec versioning — append-only ledger + rollback (Phase 0, scenario S3).
//
// Invariant: Site.specJson always mirrors the spec stored under the highest
// SiteVersion.versionNo. Every write path for Site.specJson MUST go through
// commitSpec(), which inserts the version row and updates the site in one
// transaction. Consequences:
// - No rebuild / apply / restore can ever destroy user edits silently: the
//   previous state is always already in the ledger.
// - Rollback is itself reversible: restoring version N appends a new MANUAL
//   version whose content equals N; nothing is mutated in place.
//
// Version sources (SiteVersionSource):
// - BUILD      first-ever generation for the site (initial plan draft)
// - REBUILD    later wholesale regeneration (plan regeneration, build run)
// - CHAT_APPLY a ChangePlan applied from the edit chat
// - MANUAL     content-manager saves and dashboard restores

import { Prisma, type SiteVersionSource, type PrismaClient } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { sanitizeSpec, type SiteSpec } from "@/modules/ai-gateway/spec";
import { sanitizeBlueprint, type SiteBlueprint } from "@/modules/ai-gateway/blueprint";
import { sanitizeBundle, type SiteBundle } from "@/modules/bundle/contract";
import { diffSpecs, type SpecChange } from "./version-diff";

export type VersionSource = SiteVersionSource;

export type CommitOptions = {
  /** Human-readable reason shown in the dashboard, e.g. "plan regen". */
  label?: string;
  changePlanId?: string;
  buildJobId?: string;
  /** SiteBlueprint snapshot (ENGINE-PIVOT P1) — stored on the version row and
   *  mirrored to Site.blueprintJson in the same transaction. */
  blueprint?: SiteBlueprint | null;
  /** SiteBundle snapshot (ENGINE-PIVOT P2 static engine) — same ledger
   *  semantics as blueprint: undefined = keep, null = clear, object = set. */
  bundle?: SiteBundle | null;
  /** Extra site columns persisted in the same transaction (e.g. status). */
  also?: Prisma.SiteUpdateInput;
};

type TransactionClient = Omit<PrismaClient, "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends">;

// Canonical JSON — key-order/formatting-insensitive content equality.
function canonical(value: unknown): string {
  if (value === null || typeof value === "number" || typeof value === "boolean") return JSON.stringify(value);
  if (typeof value === "string") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map((v) => canonical(v ?? null)).join(",")}]`;
  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(",")}}`;
  }
  return "null";
}

const asJson = (spec: SiteSpec) => spec as unknown as Prisma.InputJsonValue;

/**
 * Append a new spec version (unless the content is unchanged) and point the
 * site at it — atomically. Dedupes when the incoming spec canonically equals
 * the latest version, so idempotent operations (e.g. a mock build) do not
 * flood the ledger.
 */
export async function commitSpec(
  siteId: string,
  spec: SiteSpec,
  source: VersionSource,
  opts: CommitOptions = {},
  tx?: TransactionClient
): Promise<{ versionNo: number }> {
  const run = async (client: TransactionClient) => {
    // Blueprint handling (ENGINE-PIVOT P1): opts.blueprint === undefined means
    // "unchanged" — carry the site's current blueprint forward so later
    // commits (build, chat apply) keep it in the ledger instead of wiping it.
    // Explicit null clears it; a blueprint object replaces it.
    const site = await client.site.findUnique({
      where: { id: siteId },
      select: { blueprintJson: true, bundleJson: true },
    });
    const blueprint =
      opts.blueprint !== undefined
        ? opts.blueprint
        : site?.blueprintJson
          ? sanitizeBlueprint(site.blueprintJson)
          : null;
    const bundle =
      opts.bundle !== undefined ? opts.bundle : site?.bundleJson ? sanitizeBundle(site.bundleJson) : null;
    const last = await client.siteVersion.findFirst({
      where: { siteId },
      orderBy: { versionNo: "desc" },
      select: { versionNo: true, spec: true, bundle: true, blueprint: true },
    });
    // Content equality now covers ALL payloads (ENGINE-PIVOT P2 + roadmap V4):
    // a static rebuild with an unchanged spec but a new bundle is a real
    // version, and so is a dashboard-only widget edit (blueprint changed,
    // spec/bundle untouched) — the ledger invariant "every write path for
    // Site.blueprintJson goes through commitSpec" must hold for it too.
    const changed =
      !last ||
      canonical(last.spec) !== canonical(spec) ||
      canonical(last.bundle ?? null) !== canonical(bundle ?? null) ||
      canonical(last.blueprint ?? null) !== canonical(blueprint ?? null);
    const versionNo = changed ? (last?.versionNo ?? 0) + 1 : last.versionNo;
    if (changed) {
      await client.siteVersion.create({
        data: {
          siteId,
          versionNo,
          spec: asJson(spec),
          blueprint: blueprint ? (blueprint as unknown as Prisma.InputJsonValue) : Prisma.DbNull,
          bundle: bundle ? (bundle as unknown as Prisma.InputJsonValue) : Prisma.DbNull,
          source,
          label: opts.label ?? null,
          changePlanId: opts.changePlanId ?? null,
          buildJobId: opts.buildJobId ?? null,
        },
      });
    }
    await client.site.update({
      where: { id: siteId },
      data: {
        specJson: asJson(spec),
        // Write the site columns only when the caller expressed an opinion
        // (undefined = keep whatever is there — e.g. the build pipeline).
        ...(opts.blueprint !== undefined
          ? { blueprintJson: opts.blueprint ? (opts.blueprint as unknown as Prisma.InputJsonValue) : Prisma.DbNull }
          : {}),
        ...(opts.bundle !== undefined
          ? { bundleJson: opts.bundle ? (opts.bundle as unknown as Prisma.InputJsonValue) : Prisma.DbNull }
          : {}),
        ...opts.also,
      },
    });
    return { versionNo };
  };

  if (tx) return run(tx);

  // Standalone mode — retry the rare concurrent-commit race on the
  // (siteId, versionNo) unique constraint.
  for (let attempt = 0; ; attempt++) {
    try {
      return await db.$transaction(run, { timeout: 15_000 });
    } catch (e) {
      const isUniqueViolation = e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
      if (!isUniqueViolation || attempt >= 2) throw e;
    }
  }
}

/**
 * ENGINE-PIVOT P4/P5: replace the bundle of the version CREATED BY THE
 * CURRENTLY-RUNNING BUILD JOB (VERIFY repair rounds). This is deliberately
 * NOT an append: one build job = one owner-visible ledger entry; the
 * intermediate verify-failed bundles are pipeline internals, invisible once
 * the job settles. Site.bundleJson is re-mirrored in the same transaction so
 * preview/public serve the repaired bundle immediately.
 */
export async function amendVersionBundle(
  siteId: string,
  versionNo: number,
  bundle: SiteBundle
): Promise<void> {
  await db.$transaction([
    db.siteVersion.update({
      where: { siteId_versionNo: { siteId, versionNo } },
      data: {
        bundle: bundle as unknown as Prisma.InputJsonValue,
        verifyJson: Prisma.DbNull,
        verifyStatus: null,
      },
    }),
    db.site.update({
      where: { id: siteId },
      data: { bundleJson: bundle as unknown as Prisma.InputJsonValue },
    }),
  ]);
}

/** Record the VERIFY outcome on a version row (PASSED / FAILED / SKIPPED). */
export async function recordVersionVerify(
  siteId: string,
  versionNo: number,
  verifyStatus: string,
  verifyJson: unknown
): Promise<void> {
  await db.siteVersion.update({
    where: { siteId_versionNo: { siteId, versionNo } },
    data: {
      verifyStatus,
      verifyJson: verifyJson as Prisma.InputJsonValue,
    },
  });
}

export type SiteVersionListItem = {
  versionNo: number;
  source: VersionSource;
  label: string | null;
  changePlanId: string | null;
  buildJobId: string | null;
  createdAt: Date;
  isCurrent: boolean;
};

/** Newest-first version list; the highest versionNo is the live state. */
export async function listVersions(siteId: string): Promise<{
  versions: SiteVersionListItem[];
  currentVersionNo: number | null;
}> {
  const rows = await db.siteVersion.findMany({
    where: { siteId },
    orderBy: { versionNo: "desc" },
    select: {
      versionNo: true,
      source: true,
      label: true,
      changePlanId: true,
      buildJobId: true,
      createdAt: true,
    },
  });
  const currentVersionNo = rows[0]?.versionNo ?? null;
  return {
    versions: rows.map((r) => ({ ...r, isCurrent: r.versionNo === currentVersionNo })),
    currentVersionNo,
  };
}

/**
 * Restore the site spec to a stored version. Ownership/access is enforced by
 * the caller (route layer) — same pattern as the other site services.
 * Refuses while a build/plan job is in flight to avoid racing its final
 * commit; appends a MANUAL version so the pre-rollback state stays in the
 * ledger (rollback of the rollback is just another restore).
 */
export async function restoreVersion(
  siteId: string,
  versionNo: number
): Promise<{ versionNo: number; restoredFrom: number }> {
  const running = await db.buildJob.count({
    where: { siteId, status: { in: ["QUEUED", "RUNNING"] } },
  });
  if (running > 0) throw new Error("BUILD_IN_PROGRESS");

  // Spec version lock (Phase 2): a PENDING ChangePlan was computed against the
  // current spec. Restoring an older version first would make the plan apply
  // its ops on top of the WRONG baseline and silently undo the restore.
  const pending = await db.changePlan.count({ where: { siteId, status: "PENDING" } });
  if (pending > 0) throw new Error("PENDING_PLAN_LOCK");

  const target = await db.siteVersion.findUnique({
    where: { siteId_versionNo: { siteId, versionNo } },
  });
  if (!target) throw new Error("VERSION_NOT_FOUND");

  const spec = sanitizeSpec(target.spec);
  if (!spec) throw new Error("VERSION_SPEC_INVALID");
  // Restore the blueprint snapshot alongside the spec (null for pre-pivot
  // versions — the site row follows the version, never the other way round).
  const blueprint = target.blueprint ? sanitizeBlueprint(target.blueprint) : null;
  // ENGINE-PIVOT P2: restore the bundle snapshot the same way.
  const bundle = target.bundle ? sanitizeBundle(target.bundle) : null;

  const last = await db.siteVersion.findFirst({
    where: { siteId },
    orderBy: { versionNo: "desc" },
    select: { versionNo: true, spec: true, bundle: true },
  });
  if (
    last &&
    canonical(last.spec) === canonical(spec) &&
    canonical(last.bundle ?? null) === canonical(bundle ?? null)
  ) {
    // Already live — nothing to do.
    return { versionNo: last.versionNo, restoredFrom: versionNo };
  }

  const res = await commitSpec(siteId, spec, "MANUAL", { label: `restore:v${versionNo}`, blueprint, bundle });
  return { versionNo: res.versionNo, restoredFrom: versionNo };
}

// ---------- Phase 5 (roadmap: advanced versioning) ----------

export type VersionRenameResult = { versionNo: number; label: string | null };

/**
 * Name (or clear the name of) a stored version. The label is displayed in the
 * history list so the user can mark milestones ("پیش از کمپین", "v1 launch").
 */
export async function renameVersion(
  siteId: string,
  versionNo: number,
  label: string | null
): Promise<VersionRenameResult> {
  const row = await db.siteVersion.findUnique({
    where: { siteId_versionNo: { siteId, versionNo } },
    select: { id: true },
  });
  if (!row) throw new Error("VERSION_NOT_FOUND");
  const clean = label?.trim().slice(0, 80) || null;
  await db.siteVersion.update({ where: { id: row.id }, data: { label: clean } });
  return { versionNo, label: clean };
}

export type VersionDetail = {
  versionNo: number;
  source: VersionSource;
  label: string | null;
  changePlanId: string | null;
  buildJobId: string | null;
  createdAt: Date;
  isCurrent: boolean;
  spec: SiteSpec;
  /** ENGINE-PIVOT P2: bundle snapshot of this version (null for spec-only). */
  bundle: SiteBundle | null;
};

/** Full spec of one stored version (for the read-only version preview). */
export async function getVersionDetail(siteId: string, versionNo: number): Promise<VersionDetail> {
  const row = await db.siteVersion.findUnique({
    where: { siteId_versionNo: { siteId, versionNo } },
  });
  if (!row) throw new Error("VERSION_NOT_FOUND");
  const spec = sanitizeSpec(row.spec);
  if (!spec) throw new Error("VERSION_SPEC_INVALID");
  const latest = await db.siteVersion.findFirst({
    where: { siteId },
    orderBy: { versionNo: "desc" },
    select: { versionNo: true },
  });
  return {
    versionNo: row.versionNo,
    source: row.source,
    label: row.label,
    changePlanId: row.changePlanId,
    buildJobId: row.buildJobId,
    createdAt: row.createdAt,
    isCurrent: row.versionNo === latest?.versionNo,
    spec,
    bundle: row.bundle ? sanitizeBundle(row.bundle) : null,
  };
}

export type VersionDiffResult = {
  from: number;
  to: number;
  changes: SpecChange[];
};

/** Structural diff between two stored versions (from = older, to = newer). */
export async function diffVersions(siteId: string, fromNo: number, toNo: number): Promise<VersionDiffResult> {
  const rows = await db.siteVersion.findMany({
    where: { siteId, versionNo: { in: [fromNo, toNo] } },
  });
  const from = rows.find((r) => r.versionNo === fromNo);
  const to = rows.find((r) => r.versionNo === toNo);
  if (!from || !to) throw new Error("VERSION_NOT_FOUND");
  const specA = sanitizeSpec(from.spec);
  const specB = sanitizeSpec(to.spec);
  if (!specA || !specB) throw new Error("VERSION_SPEC_INVALID");
  return { from: fromNo, to: toNo, changes: diffSpecs(specA, specB) };
}
