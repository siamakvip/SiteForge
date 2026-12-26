// Section management for the Visual Editor (roadmap V6).
//
// ZERO-TOKEN contract (identical to widgets V4): every operation is a pure
// data edit on the site's spec — no AI call. The edit lands in the
// append-only ledger as a MANUAL version through commitSpec, protected by
// rollback like every other write path.
//
// Live-ness follows the engine, and the UI says so honestly:
//   - spec-rendered sites (no bundle): the preview surface renders the spec
//     on every request — an edit is live immediately.
//   - bundle engines (static/react): the site serves the BUILT HTML, so the
//     editor offers an explicit "Apply to live site" action that enqueues a
//     REVISION build (the same materialization path a chat apply uses).
//
// Props are normalized through the declarative section schemas
// (sections/schema.ts) — unknown agent keys survive, everything the
// renderer reads is schema-clamped. The pure normalization lives in
// sections/normalize.ts (unit-testable without a db).

import { db } from "@/lib/db";
import { commitSpec } from "@/modules/builder/versioning";
import { sanitizeSpec, type SiteSpec } from "@/modules/ai-gateway/spec";
import { sectionCatalog, type SectionCatalogEntry } from "@/sections/schema";
import { normalizePageSections, normalizeSpecPages, type SectionNormalized } from "@/sections/normalize";

export { MAX_SECTIONS_PER_PAGE, normalizePageSections } from "@/sections/normalize";
export type { SectionNormalized } from "@/sections/normalize";

export class SectionError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Catalog for the editor, with content-list options bound to THIS site. */
function catalogFor(spec: SiteSpec): SectionCatalogEntry[] {
  const ctOptions = (spec.contentTypes ?? []).map((ct) => ({ value: ct.name, label: ct.label || ct.name }));
  if (ctOptions.length === 0) return sectionCatalog();
  return sectionCatalog().map((entry) =>
    entry.type !== "content-list"
      ? entry
      : {
          ...entry,
          fields: entry.fields.map((field) =>
            field.key !== "contentType" ? field : { ...field, options: ctOptions }
          ),
        }
  );
}

export type SectionsPayload = {
  pages: { path: string; title: string; sections: SectionNormalized[] }[];
  catalog: SectionCatalogEntry[];
};

/** GET — pages with their current sections + the editor catalog. */
export async function listSiteSections(siteId: string): Promise<SectionsPayload> {
  const site = await db.site.findUnique({ where: { id: siteId }, select: { specJson: true } });
  const spec = sanitizeSpec(site?.specJson);
  return {
    pages: normalizeSpecPages(spec),
    catalog: spec ? catalogFor(spec) : sectionCatalog(),
  };
}

export type SaveSectionsResult = {
  pagePath: string;
  sections: SectionNormalized[];
  versionNo: number;
};

/** PUT body: { pagePath: slug, sections: [{ id?, type, variant?, props? }] }. */
export async function savePageSections(siteId: string, body: unknown): Promise<SaveSectionsResult> {
  const site = await db.site.findUnique({ where: { id: siteId } });
  if (!site || site.status === "DELETED") {
    throw new SectionError("SITE_NOT_FOUND", "Site not found.");
  }
  const spec = sanitizeSpec(site.specJson);
  if (!spec) throw new SectionError("SITE_HAS_NO_SPEC", "Site has no valid spec.");

  // A PENDING ChangePlan was computed against the CURRENT spec — the same
  // lock as content-manager saves and widget edits (applying the plan later
  // must not overwrite fresh dashboard edits silently).
  const pending = await db.changePlan.count({ where: { siteId, status: "PENDING" } }).catch(() => 0);
  if (pending > 0) {
    throw new SectionError("PENDING_PLAN_LOCK", "Apply or discard the pending change plan first.");
  }

  const b = isRecord(body) ? body : {};
  const pagePath = typeof b.pagePath === "string" ? b.pagePath : "";
  const page = spec.pages.find((p) => p.slug === pagePath);
  if (!page) {
    throw new SectionError("UNKNOWN_PAGE", `Page "${pagePath}" does not exist on this site.`);
  }

  const contentTypeNames = (spec.contentTypes ?? []).map((ct) => ct.name);
  const sections = normalizePageSections(b.sections, { contentTypeNames });
  page.sections = sections.map((s) => ({
    id: s.id,
    type: s.type,
    props: s.props,
    ...(s.variant ? { variant: s.variant } : {}),
  }));

  // Content-manager semantics: MANUAL ledger version; commitSpec dedupes an
  // unchanged save (canonical equality) so idempotent saves don't flood.
  const { versionNo } = await commitSpec(siteId, spec, "MANUAL", {
    label: `sections: ${pagePath}`,
  });
  return { pagePath, sections: normalizePageSections(page.sections, { contentTypeNames }), versionNo };
}
