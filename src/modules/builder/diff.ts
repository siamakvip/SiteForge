// ChangePlan diff application. Pure function over SiteSpec — nothing here
// touches the DB; callers persist the resulting JSON.

import type {
  ChangePlanOp,
  SiteSpec,
  SiteSpecContentType,
  SiteSpecSection,
} from "@/modules/ai-gateway/spec";
import { safeSlug, SECTION_TYPES } from "@/modules/ai-gateway/spec";

const DARK = { bg: "#0C0C14", surface: "#15151F", text: "#ECECF1", muted: "#9CA3AF" };
const LIGHT = { bg: "#FBFAF7", surface: "#FFFFFF", text: "#1C1B22", muted: "#6B7280" };

function sectionId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

export type ApplyOpsFailure = { index: number; type: string; reason: string };

export type ApplyOpsReport = {
  spec: SiteSpec;
  /** Ops applied successfully. */
  applied: number;
  /** Ops skipped, with the reason each one was rejected (problem 11 fix). */
  failed: ApplyOpsFailure[];
};

export function applyOps(spec: SiteSpec, ops: ChangePlanOp[]): ApplyOpsReport {
  let current: SiteSpec = JSON.parse(JSON.stringify(spec));
  let applied = 0;
  const failed: ApplyOpsFailure[] = [];

  ops.forEach((op, index) => {
    try {
      current = applyOne(current, op);
      applied += 1;
    } catch (e) {
      // A failing op is skipped; others still apply — but the rejection is
      // reported to the caller instead of being swallowed silently.
      failed.push({
        index,
        type: typeof op?.type === "string" ? op.type : "unknown",
        reason: e instanceof Error ? e.message : "unknown error",
      });
    }
  });

  return { spec: current, applied, failed };
}

function applyOne(spec: SiteSpec, op: ChangePlanOp): SiteSpec {
  switch (op.type) {
    case "setBrandColor": {
      const primary = op.params.primary;
      const secondary = op.params.secondary;
      if (typeof primary === "string" && /^#[0-9a-fA-F]{6}$/.test(primary)) {
        spec.brand.colors.primary = primary;
      }
      if (typeof secondary === "string" && /^#[0-9a-fA-F]{6}$/.test(secondary)) {
        spec.brand.colors.secondary = secondary;
      }
      return spec;
    }

    case "setTheme": {
      const theme = op.params.theme === "light" ? "light" : "dark";
      spec.brand.theme = theme;
      const preset = theme === "light" ? LIGHT : DARK;
      spec.brand.colors = {
        ...spec.brand.colors,
        bg: preset.bg,
        surface: preset.surface,
        text: preset.text,
        muted: preset.muted,
      };
      return spec;
    }

    case "rewriteSectionText": {
      const pageSlug = safeSlug(String(op.params.pageSlug ?? "home"));
      const page = spec.pages.find((p) => p.slug === pageSlug) ?? spec.pages[0];
      if (!page) throw new Error(`page "${pageSlug}" not found`);
      const sectionIdFilter = typeof op.params.sectionId === "string" ? op.params.sectionId : null;
      let section: SiteSpecSection | undefined;
      if (sectionIdFilter) {
        // Phase 1 (S2): an explicit sectionId MUST resolve. The old behavior —
        // silently falling back to the hero — let the model target a deleted
        // or renamed section and overwrite the wrong text unnoticed.
        section = page.sections.find((s) => s.id === sectionIdFilter);
        if (!section) {
          throw new Error(`sectionId "${sectionIdFilter}" not found on page "${pageSlug}"`);
        }
      } else {
        // No id given: default to the hero of the page, else first section.
        section = page.sections.find((s) => s.type === "hero") ?? page.sections[0];
      }
      if (!section) return spec;
      if (typeof op.params.title === "string") section.props.title = op.params.title;
      if (typeof op.params.subtitle === "string") section.props.subtitle = op.params.subtitle;
      if (Array.isArray(op.params.body) && op.params.body.every((b) => typeof b === "string")) {
        section.props.body = op.params.body;
      }
      return spec;
    }

    case "addSection": {
      const pageSlug = safeSlug(String(op.params.pageSlug ?? "home"));
      const sectionType = String(op.params.sectionType ?? "text");
      // Phase 1 (S2): unknown section types previously slipped into the spec
      // and rendered as an invisible empty node — reject them explicitly.
      if (!SECTION_TYPES.includes(sectionType as SiteSpecSection["type"])) {
        throw new Error(`unknown sectionType "${sectionType}"`);
      }
      const props = (op.params.props as Record<string, unknown>) ?? {};
      let page = spec.pages.find((p) => p.slug === pageSlug);
      if (!page) {
        const pageTitle = String(op.params.pageTitle ?? pageSlug);
        page = { slug: pageSlug, title: pageTitle, navLabel: String(op.params.navLabel ?? pageTitle), sections: [] };
        spec.pages.push(page);
        if (!spec.nav.some((n) => n.pageSlug === pageSlug)) {
          spec.nav.push({ label: page.navLabel ?? pageTitle, pageSlug });
        }
      }
      const section: SiteSpecSection = {
        id: sectionId(`${pageSlug}-${sectionType}`),
        type: sectionType as SiteSpecSection["type"],
        props,
      };
      // content-list sections must reference an existing contentType
      if (section.type === "content-list") {
        const ctName = String(props.contentType ?? "");
        if (!spec.contentTypes?.some((ct) => ct.name === ctName)) {
          throw new Error("content-list references missing contentType");
        }
      }
      page.sections.push(section);
      return spec;
    }

    // ---------- Phase 5 (roadmap: chat function-calling ops) ----------

    case "deletePage": {
      const pageSlug = safeSlug(String(op.params.pageSlug ?? ""));
      const pageIdx = spec.pages.findIndex((p) => p.slug === pageSlug);
      if (!pageSlug || pageIdx < 0) throw new Error(`page "${pageSlug}" not found`);
      if (spec.pages.length <= 1) {
        throw new Error("cannot delete the last remaining page");
      }
      spec.pages.splice(pageIdx, 1);
      // Remove nav entries pointing at the deleted page.
      spec.nav = spec.nav.filter((n) => n.pageSlug !== pageSlug);
      // Remove footer links that point at the deleted page's route.
      for (const col of spec.footer.columns) {
        col.links = col.links.filter((l) => l.href !== `/${pageSlug}`);
      }
      return spec;
    }

    case "moveSection": {
      const pageSlug = safeSlug(String(op.params.pageSlug ?? ""));
      const secId = String(op.params.sectionId ?? "");
      const direction = op.params.direction === "up" ? "up" : op.params.direction === "down" ? "down" : null;
      const page = spec.pages.find((p) => p.slug === pageSlug);
      const idx = page?.sections.findIndex((s) => s.id === secId) ?? -1;
      if (!page || idx < 0) throw new Error(`sectionId "${secId}" not found on page "${pageSlug}"`);
      if (!direction) throw new Error('direction must be "up" or "down"');
      const target = direction === "up" ? idx - 1 : idx + 1;
      if (target < 0 || target >= page.sections.length) {
        throw new Error(`section is already at the ${direction === "up" ? "top" : "bottom"}`);
      }
      const [moved] = page.sections.splice(idx, 1);
      page.sections.splice(target, 0, moved);
      return spec;
    }

    case "replaceImage": {
      const pageSlug = safeSlug(String(op.params.pageSlug ?? ""));
      const secId = String(op.params.sectionId ?? "");
      const query = typeof op.params.imageQuery === "string" ? op.params.imageQuery.trim().slice(0, 120) : "";
      if (!query) throw new Error("imageQuery is required (short visual description)");
      const page = spec.pages.find((p) => p.slug === pageSlug);
      const section = page?.sections.find((s) => s.id === secId);
      if (!page || !section) throw new Error(`sectionId "${secId}" not found on page "${pageSlug}"`);

      // Item-level replacement (gallery / content-list item) when itemIndex given.
      const itemIndex = typeof op.params.itemIndex === "number" ? op.params.itemIndex : Number(op.params.itemIndex);
      if (op.params.itemIndex !== undefined && Number.isInteger(itemIndex) && itemIndex >= 0) {
        const items = Array.isArray(section.props.items) ? (section.props.items as Record<string, unknown>[]) : undefined;
        const item = items?.[itemIndex];
        if (!item) throw new Error(`itemIndex ${itemIndex} out of range`);
        // Clear any media ref / external URL so the image pipeline regenerates
        // the slot from the new imageQuery (contentHash changes → new image).
        delete item.image;
        item.imageQuery = query;
        return spec;
      }

      // Section-level replacement (hero panel).
      delete section.props.image;
      section.props.imageQuery = query;
      return spec;
    }

    case "updateContact": {
      for (const page of spec.pages) {
        for (const section of page.sections) {
          if (section.type !== "contact") continue;
          if (typeof op.params.email === "string") section.props.email = op.params.email;
          if (typeof op.params.phone === "string") section.props.phone = op.params.phone;
          if (typeof op.params.address === "string") section.props.address = op.params.address;
          if (typeof op.params.hours === "string") section.props.hours = op.params.hours;
        }
      }
      return spec;
    }

    case "addContentType": {
      const raw = op.params.contentType as Partial<SiteSpecContentType> | undefined;
      if (!raw || typeof raw.name !== "string" || !Array.isArray(raw.fields)) {
        throw new Error("invalid contentType payload");
      }
      const name = safeSlug(raw.name).replace(/-/g, "_");
      if (!name) throw new Error("invalid contentType name");
      spec.contentTypes = spec.contentTypes ?? [];

      // Replace an existing type with the same name, otherwise append.
      const existingIdx = spec.contentTypes.findIndex((ct) => ct.name === name);
      const contentType: SiteSpecContentType = {
        name,
        label: typeof raw.label === "string" ? raw.label : name,
        fields: raw.fields.map((f) => ({
          name: safeSlug(String((f as { name?: unknown }).name ?? "field")).replace(/-/g, "_") || "field",
          label: String((f as { label?: unknown }).label ?? "Field"),
          type: (["text", "textarea", "number", "image", "date", "boolean"].includes(
            String((f as { type?: unknown }).type)
          )
            ? String((f as { type?: unknown }).type)
            : "text") as SiteSpecContentType["fields"][number]["type"],
        })),
        items: Array.isArray(raw.items) ? raw.items : [],
      };
      if (existingIdx >= 0) spec.contentTypes[existingIdx] = contentType;
      else spec.contentTypes.push(contentType);
      return spec;
    }

    default:
      throw new Error(`unknown op type: ${op.type}`);
  }
}
