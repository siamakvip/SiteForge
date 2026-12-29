// Advanced media archive (roadmap V7) — PURE helpers, no DB / no node:*.
//
// Everything the archive feature needs to be trustworthy is decided here so
// it stays unit-testable: tag/alt validation, the dual media-ref contract
// ("sf-media:<id>" in specs, "/api/media/<id>" in widget props), JSON usage
// scanning, the archive query builder and the deletion policy.
// The DB-touching wrappers live in service.ts (module pattern).

// Structural subset of the mediaAsset query shape — avoids importing the
// Prisma namespace (driver-adapter clients don't export model where-inputs).
export type ArchiveWhere = {
  siteId: string;
  status: "READY";
  kind?: "GENERATED" | "UPLOADED";
  tags?: { has?: string; hasSome?: string[] };
  OR?: Array<{
    alt?: { contains: string; mode: "insensitive" };
    prompt?: { contains: string; mode: "insensitive" };
    provider?: { contains: string; mode: "insensitive" };
    slotType?: { contains: string; mode: "insensitive" };
    tags?: { has?: string; hasSome?: string[] };
  }>;
};

// ---------- limits ----------
export const MAX_TAGS = 12;
export const MAX_TAG_LEN = 24;
export const MAX_ALT_LEN = 200;

export type ArchiveMediaItem = {
  id: string;
  url: string;
  alt: string;
  kind: string;
  mime: string;
  size: number;
  slotType: string;
  pageSlug: string;
  provider: string;
  tags: string[];
  width: number;
  height: number;
  createdAt: Date;
};

export type ArchiveStats = {
  ready: number;
  failed: number;
  generated: number;
  uploaded: number;
  bytes: number;
};

// ---------- validation ----------

/**
 * Normalize a tag list from a JSON body: strings only, trimmed, deduped
 * (case-insensitive, first wins), stored lowercase, clamped to the limits.
 * Never throws — an invalid entry degrades to a filtered list.
 */
export function sanitizeTags(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const entry of raw) {
    if (typeof entry !== "string") continue;
    const tag = entry.trim().slice(0, MAX_TAG_LEN).toLowerCase();
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    out.push(tag);
    if (out.length >= MAX_TAGS) break;
  }
  return out;
}

/** Clamp user-provided alt text; non-strings become "" (decorative image). */
export function sanitizeAlt(raw: unknown): string {
  return typeof raw === "string" ? raw.trim().slice(0, MAX_ALT_LEN) : "";
}

// ---------- media ref contract (both storage shapes) ----------

/**
 * Every textual shape that can reference an asset:
 *  - "sf-media:<id>" — the SPEC contract (sections, content manager, editor)
 *  - "/api/media/<id>" — the PROPS contract (widget/shell schema fields)
 * The lookahead guard keeps id-prefix collisions impossible ("abc" must not
 * match "abc123").
 */
export function mediaRefPatterns(assetId: string): RegExp[] {
  const safe = assetId.replace(/[^A-Za-z0-9]/g, "");
  return [
    new RegExp(`sf-media:${safe}(?![A-Za-z0-9])`),
    new RegExp(`/api/media/${safe}(?![A-Za-z0-9])`),
  ];
}

/** True when a raw string (whole JSON dump or single value) references the asset. */
export function textMatchesMediaRef(text: string, assetId: string): boolean {
  return mediaRefPatterns(assetId).some((re) => re.test(text));
}

function stringRefersTo(v: unknown, assetId: string): boolean {
  return typeof v === "string" && textMatchesMediaRef(v, assetId);
}

/**
 * Walk arbitrary parsed JSON and collect the JSON-path of every string that
 * references the asset (either contract shape). Paths use the jQuery-ish
 * "$.pages[0].sections[2].props.image" form — stable enough to count and
 * display, never shown as raw internals to users.
 */
export function scanJsonForRef(value: unknown, assetId: string, path = "$"): string[] {
  if (stringRefersTo(value, assetId)) return [path];
  if (Array.isArray(value)) {
    const hits: string[] = [];
    value.forEach((item, i) => hits.push(...scanJsonForRef(item, assetId, `${path}[${i}]`)));
    return hits;
  }
  if (value && typeof value === "object") {
    const hits: string[] = [];
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      hits.push(...scanJsonForRef(v, assetId, `${path}.${k}`));
    }
    return hits;
  }
  return [];
}

/** Parse-and-scan a JSON column; unparseable columns fall back to a raw hit. */
export function scanJsonColumn(
  column: unknown,
  assetId: string
): { paths: string[]; rawHit: boolean } {
  if (column === null || column === undefined) return { paths: [], rawHit: false };
  if (typeof column === "string") {
    if (!textMatchesMediaRef(column, assetId)) return { paths: [], rawHit: false };
    try {
      return { paths: scanJsonForRef(JSON.parse(column), assetId), rawHit: true };
    } catch {
      return { paths: [], rawHit: true };
    }
  }
  // Prisma JSON columns arrive already parsed.
  if (!textMatchesMediaRef(JSON.stringify(column), assetId)) return { paths: [], rawHit: false };
  return { paths: scanJsonForRef(column, assetId), rawHit: true };
}

// ---------- archive query ----------

export type ArchiveQuery = {
  siteId: string;
  query?: string | null;
  kind?: string | null;
  tag?: string | null;
};

/**
 * Build the Prisma where for the archive list: READY assets only, optional
 * kind filter (enum-exact), optional exact tag, and the V2 text search over
 * alt/prompt/provider/slotType/tags. Pure — the service just passes it on.
 */
export function archiveWhere(opts: ArchiveQuery): ArchiveWhere {
  const q = (opts.query ?? "").trim();
  const kind = opts.kind === "GENERATED" || opts.kind === "UPLOADED" ? opts.kind : null;
  const tag = (opts.tag ?? "").trim().toLowerCase();
  return {
    siteId: opts.siteId,
    status: "READY",
    ...(kind ? { kind } : {}),
    ...(tag ? { tags: { has: tag } } : {}),
    ...(q
      ? {
          OR: [
            { alt: { contains: q, mode: "insensitive" } },
            { prompt: { contains: q, mode: "insensitive" } },
            { provider: { contains: q, mode: "insensitive" } },
            { slotType: { contains: q, mode: "insensitive" } },
            { tags: { has: q } },
            { tags: { hasSome: q.split(/\s+/).filter((t) => t.length > 1) } },
          ],
        }
      : {}),
  };
}

// ---------- stats ----------

type GroupRow = { kind: string; status: string; _count: { kind: number }; _sum: { size: number | null } };

/** Reduce groupBy rows into the archive stats card. Pure for unit tests. */
export function reduceStats(rows: GroupRow[]): ArchiveStats {
  const stats: ArchiveStats = { ready: 0, failed: 0, generated: 0, uploaded: 0, bytes: 0 };
  for (const row of rows) {
    if (row.status === "READY") {
      stats.ready += row._count.kind;
      if (row.kind === "GENERATED") stats.generated += row._count.kind;
      if (row.kind === "UPLOADED") stats.uploaded += row._count.kind;
      stats.bytes += row._sum.size ?? 0;
    } else if (row.status === "FAILED") {
      stats.failed += row._count.kind;
    }
  }
  return stats;
}

// ---------- deletion policy ----------

export type DeletionVerdict = { ok: true } | { ok: false; code: "MEDIA_IN_USE" | "MEDIA_NOT_DELETABLE" };

/**
 * The archive lists READY assets; a READY asset may be deleted only when the
 * current spec, blueprint and live bundle hold no reference to it (either
 * contract shape). FAILED assets are cleaned by the retry flow, not here.
 */
export function canDeleteAsset(asset: { status: string }, refPaths: string[], rawHit: boolean): DeletionVerdict {
  if (asset.status !== "READY") return { ok: false, code: "MEDIA_NOT_DELETABLE" };
  if (refPaths.length > 0 || rawHit) return { ok: false, code: "MEDIA_IN_USE" };
  return { ok: true };
}
