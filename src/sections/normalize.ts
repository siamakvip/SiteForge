// Pure section-list normalization (roadmap V6 — Visual Editor).
//
// The storage-boundary shape check for editor-saved page sections — NO db
// imports (unit tests import this directly, per the repo's unit-test
// convention). The service (modules/sections/service.ts) wraps it with
// access checks, the PENDING-plan lock and the MANUAL ledger commit.

import { sanitizeSpec, SECTION_TYPES, SECTION_VARIANTS, type SiteSpecSectionType } from "@/modules/ai-gateway/spec";
import { SECTION_SCHEMAS, validateSectionProps } from "@/sections/schema";

/** Layout/complexity cap — the renderers tolerate more, the editor keeps
 *  pages sane (and payloads bounded). */
export const MAX_SECTIONS_PER_PAGE = 20;

export type SectionNormalized = {
  id: string;
  type: SiteSpecSectionType;
  variant?: string;
  props: Record<string, unknown>;
};

const ID_RE = /^[A-Za-z0-9_-]{1,60}$/;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/**
 * Normalize a full-page section array from the editor. Unknown
 * types/variants fall away, ids are preserved-or-generated and made unique,
 * props pass through the schema. `contentTypeNames` guards content-list
 * sections: unknown names coerce to the first type, and with NO content
 * types on the site the section is dropped (it would render empty anyway).
 */
export function normalizePageSections(
  raw: unknown,
  opts: { contentTypeNames: string[] }
): SectionNormalized[] {
  if (!Array.isArray(raw)) return [];
  const out: SectionNormalized[] = [];
  const seenIds = new Set<string>();
  for (const item of raw.slice(0, MAX_SECTIONS_PER_PAGE)) {
    if (!isRecord(item)) continue;
    const type = item.type;
    if (typeof type !== "string" || !SECTION_TYPES.includes(type as SiteSpecSectionType)) continue;
    const schemaType = type as SiteSpecSectionType;

    // content-list needs a live contentType to render anything.
    let props = isRecord(item.props) ? item.props : {};
    if (schemaType === "content-list") {
      const names = opts.contentTypeNames;
      if (names.length === 0) continue;
      if (!(typeof props.contentType === "string" && names.includes(props.contentType))) {
        props = { ...props, contentType: names[0] };
      }
    }

    let id = typeof item.id === "string" && ID_RE.test(item.id) ? item.id : "";
    if (!id || seenIds.has(id)) {
      do {
        id = `sec-${Math.random().toString(36).slice(2, 10)}`;
      } while (seenIds.has(id));
    }
    seenIds.add(id);

    const variant =
      typeof item.variant === "string" && (SECTION_VARIANTS[schemaType] ?? []).includes(item.variant)
        ? item.variant
        : undefined;

    const section: SectionNormalized = {
      id,
      type: schemaType,
      props: validateSectionProps(SECTION_SCHEMAS[schemaType], props),
    };
    if (variant) section.variant = variant;
    out.push(section);
  }
  return out;
}

/** Sections of every page of a spec, normalized (read path for GET/pages). */
export function normalizeSpecPages(spec: ReturnType<typeof sanitizeSpec>): {
  path: string;
  title: string;
  sections: SectionNormalized[];
}[] {
  const contentTypeNames = (spec?.contentTypes ?? []).map((ct) => ct.name);
  return (spec?.pages ?? []).map((p) => ({
    path: p.slug,
    title: p.title,
    sections: normalizePageSections(p.sections, { contentTypeNames }),
  }));
}
