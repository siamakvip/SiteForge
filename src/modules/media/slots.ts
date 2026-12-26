// Image slot scanning — WHERE images go and WHAT they should depict (Phase 2).
//
// "Content-aware selection" (roadmap): the slot carries the text of the exact
// page/section/item it belongs to, so the selected/generated image matches the
// page topic instead of being a generic shared visual. A slot that is not
// filled (budget cap, provider failure) simply keeps its gradient — the
// renderer never breaks.
//
// Aspect rules per section type (roadmap: کیفیت و نسبت):
// - hero split panel   → 16:9 wide   (1280×720)
// - gallery (rows)     → 1:1 square  (800×800)
// - gallery (mosaic)   → feature tile 4:3 (1200×900), rest 1:1 (800×800)
// - content-list thumb → 4:3         (640×480)
// Slots outside these section types keep their current design (icons,
// gradients) — image placement stays curated, not sprayed everywhere.

import { createHash } from "node:crypto";
import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { designOf } from "@/modules/runtime-engine/helpers";
import { isMediaRef, mediaRefOf, mediaUrl } from "./refs";

// Re-export the client-safe ref helpers so server callers have one module.
export { isMediaRef, mediaRefOf, mediaUrl };

// ---------- media refs ----------
// (moved to ./refs.ts — client-safe; re-exported above)

// ---------- aspect rules ----------

export type SlotAspect = { w: number; h: number; label: string };

export const ASPECTS: Record<string, SlotAspect> = {
  heroWide: { w: 1280, h: 720, label: "16:9" },
  gallerySquare: { w: 800, h: 800, label: "1:1" },
  galleryFeature: { w: 1200, h: 900, label: "4:3" },
  contentThumb: { w: 640, h: 480, label: "4:3" },
};

/** Minimum accepted pixel width — smaller results are rejected (redrawn as
 *  FAILED → gradient) so an upscaled blur never reaches the page. */
export const MIN_IMAGE_WIDTH = 480;

// ---------- keyword extraction (content-aware selection input) ----------

// Small closed stopword sets — enough to keep prompts on-topic without a
// heavyweight NLP dependency. Persian stopwords cover the common filler words
// of generated site copy.
const STOPWORDS_EN = new Set(
  ("a an and are as at be but by for from has have how in is it its of on or our ours that the their them they this to we what when where which who will with you your us can help more get make made using use used every all any per via also than then so such very much many most more some here there about into over under again further once because while during before after above below up down out off own same too s t just don now").split(" ")
);

const STOPWORDS_FA = new Set(
  ("ما شما او آنها این آن که را با برای از به در و یا هم هر نیز اما اما یعنی چون وقتی همه هیچ خیلی بیشتر بهترین برخی چیز چیزی کار کردن شدن بود شدن دارد دارند دارد کنید می کنید است هستند بود هست باشد شود می شود طریق مورد موارد خود همین دیگر دیگران بین روی زیر بالا پایین کنار بر طبق مثل مانند کلیه تمام یک دو سه اول دوم آخر همچنین بنابراین ولی لذا تا اگر چه بس می بسیار نظیر انواع شیوه نوع حالت").split(" ")
);

/**
 * Top content keywords of a text, Unicode-aware (works for Persian and
 * Latin scripts). Order-stable: same text → same keywords → same prompt →
 * same image (determinism the cache relies on).
 */
export function contentKeywords(text: string, max = 6): string[] {
  const words = text
    .split(/[^\p{L}\p{N}]+/u)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2);
  const seenLower = new Set<string>();
  const out: string[] = [];
  for (const w of words) {
    const probe = w.toLowerCase();
    if (STOPWORDS_EN.has(probe) || STOPWORDS_FA.has(w)) continue;
    if (seenLower.has(probe)) continue;
    seenLower.add(probe);
    out.push(w);
    if (out.length >= max) break;
  }
  return out;
}

function sectionText(section: SiteSpecSection): string {
  const parts: string[] = [];
  const props = section.props;
  for (const key of ["title", "subtitle", "eyebrow", "caption"]) {
    if (typeof props[key] === "string") parts.push(props[key] as string);
  }
  for (const key of ["body", "items", "plans", "faqs"]) {
    const v = props[key];
    if (Array.isArray(v)) {
      for (const item of v) {
        if (typeof item === "string") parts.push(item);
        else if (item && typeof item === "object") {
          for (const k of ["title", "caption", "q", "quote", "text", "value"]) {
            const s = (item as Record<string, unknown>)[k];
            if (typeof s === "string") parts.push(s);
          }
        }
      }
    }
  }
  return parts.join(" ").slice(0, 600);
}

// ---------- slot model ----------

export type ImageSlot = {
  /** Stable slot identity — (siteId, slotKey) is unique in the DB. */
  key: string;
  slotType: "hero" | "gallery" | "content-list";
  /** Source routing (roadmap V2 — multi-source image system):
   *  - "svg"    → schematic/diagram/infographic content: deterministic local
   *               SVG generator (crisp at any size, zero external cost).
   *  - "ai-gen" → pictorial content: the configured AI image provider
   *               (archive reuse via contentHash happens before any generate). */
  strategy: "svg" | "ai-gen";
  /** Content keywords of THIS slot (tags for the media archive + prompt input). */
  keywords: string[];
  pageSlug: string;
  sectionId: string;
  /** Where the ref is written back (pipeline only). */
  target:
    | { kind: "sectionProp"; prop: "image" }
    | { kind: "galleryItem"; itemIndex: number }
    | { kind: "contentItem"; contentType: string; itemIndex: number };
  aspect: SlotAspect;
  /** Selection prompt/query — derived from THIS slot's own text. */
  prompt: string;
  /** Short visual motif override coming from the planner (optional). */
  imageQuery: string | null;
  /** Content-derived alt text (site locale). */
  alt: string;
  /** Cache key: same content + palette + aspect → reuse asset, no re-cost. */
  contentHash: string;
};

function hashOf(parts: (string | number)[]): string {
  return createHash("sha256").update(parts.join("|"), "utf8").digest("hex").slice(0, 16);
}

function designSummary(spec: SiteSpec): string {
  const c = spec.brand.colors;
  const d = designOf(spec);
  return [c.primary, c.secondary, c.bg, spec.brand.theme, d.radius, d.motion, spec.locale].join(",");
}

function styleHint(spec: SiteSpec): string {
  const d = designOf(spec);
  const theme = spec.brand.theme === "dark" ? "dark background artwork" : "light background artwork";
  const motion = d.motion === "expressive" ? "bold dynamic composition" : d.motion === "none" ? "calm static composition" : "balanced composition";
  return `${theme}, ${motion}`;
}

function truncate(s: string, n: number): string {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}

// Schematic content routes to the deterministic SVG generator, pictorial
// content to the AI provider (roadmap: PLAN decides per image type/use).
const DIAGRAM_RE =
  /\b(diagram|schematic|chart|graph|infographic|flowchart|org ?chart|timeline|roadmap|architecture|blueprint|schema)\b|(نمودار|شماتیک|اینفوگرافیک|فلوچارت|چارت|نقشه راه|جدول زمانی|ساختار سازمانی)/i;

function slotStrategy(query: string | null, keywords: string[]): "svg" | "ai-gen" {
  const text = `${query ?? ""} ${keywords.join(" ")}`;
  return DIAGRAM_RE.test(text) ? "svg" : "ai-gen";
}

/**
 * Walk the spec and return every fillable image slot with its content-derived
 * selection prompt. Slots only exist where the design actually renders an
 * image (hero split panel, gallery tiles, content-list thumbs with an image
 * field) — everything else intentionally stays icon/gradient based.
 */
export function scanImageSlots(spec: SiteSpec): ImageSlot[] {
  const slots: ImageSlot[] = [];
  const design = designSummary(spec);

  for (const page of spec.pages) {
    const pageContext = [page.title, page.seo?.description ?? ""].filter(Boolean).join(" ");
    for (const section of page.sections) {
      // 1) hero — only the split variant has the visual panel.
      if (section.type === "hero" && section.variant === "split") {
        const query = typeof section.props.imageQuery === "string" && section.props.imageQuery.trim() ? section.props.imageQuery.trim() : null;
        const keywords = query ? contentKeywords(query) : contentKeywords(`${pageContext} ${sectionText(section)}`) || contentKeywords(spec.brand.tagline);
        slots.push({
          key: `hero:${page.slug}:${section.id}`,
          slotType: "hero",
          strategy: slotStrategy(query, keywords),
          keywords,
          pageSlug: page.slug,
          sectionId: section.id,
          target: { kind: "sectionProp", prop: "image" },
          aspect: ASPECTS.heroWide,
          prompt: `${truncate(keywords.join(", "), 160)}. wide hero illustration, ${styleHint(spec)}`,
          imageQuery: query,
          alt: truncate([section.props.title, page.title].filter((x) => typeof x === "string").join(" — ") || page.title, 120),
          contentHash: hashOf(["hero", design, page.slug, section.id, keywords.join(","), query ?? ""]),
        });
        continue;
      }

      // 2) gallery — one slot per tile (aspect follows the variant).
      if (section.type === "gallery") {
        const variant = section.variant ?? "rows";
        const items = Array.isArray(section.props.items) ? section.props.items : [];
        items.forEach((item, i) => {
          if (!item || typeof item !== "object") return;
          const it = item as Record<string, unknown>;
          if (isMediaRef(it.image)) return; // user-uploaded refs are never re-generated
          const caption = typeof it.caption === "string" && it.caption.trim() ? it.caption : `${page.title} ${i + 1}`;
          const query = typeof it.imageQuery === "string" && it.imageQuery.trim() ? it.imageQuery.trim() : null;
          const keywords = query ? contentKeywords(query) : contentKeywords(`${caption} ${pageContext}`);
          const aspect = variant === "mosaic" && i === 0 ? ASPECTS.galleryFeature : ASPECTS.gallerySquare;
          slots.push({
            key: `gallery:${section.id}:${i}`,
            slotType: "gallery",
            strategy: slotStrategy(query, keywords),
            keywords,
            pageSlug: page.slug,
            sectionId: section.id,
            target: { kind: "galleryItem", itemIndex: i },
            aspect,
            prompt: `${truncate(keywords.join(", "), 160)}. ${variant === "mosaic" && i === 0 ? "feature" : "square"} gallery image, ${styleHint(spec)}`,
            imageQuery: query,
            alt: truncate(caption, 120),
            contentHash: hashOf(["gallery", design, page.slug, section.id, String(i), keywords.join(","), query ?? ""]),
          });
        });
        continue;
      }

      // 3) content-list — thumbs only when the contentType HAS an image field.
      if (section.type === "content-list") {
        const ctName = typeof section.props.contentType === "string" ? section.props.contentType : "";
        const ct = spec.contentTypes?.find((c) => c.name === ctName);
        if (!ct) continue;
        const imageField = ct.fields.find((f) => f.type === "image");
        if (!imageField) continue;
        ct.items.forEach((item, i) => {
          if (isMediaRef(item[imageField.name])) return;
          const titleField = ct.fields.find((f) => f.type === "text") ?? ct.fields[0];
          const titleVal = typeof item[titleField?.name ?? "title"] === "string" ? String(item[titleField?.name ?? "title"]) : `${ct.label} ${i + 1}`;
          const query = typeof item.imageQuery === "string" && item.imageQuery.trim() ? String(item.imageQuery).trim() : null;
          const keywords = query ? contentKeywords(query) : contentKeywords(`${titleVal} ${pageContext}`);
          slots.push({
            key: `content:${ct.name}:${i}`,
            slotType: "content-list",
            strategy: slotStrategy(query, keywords),
            keywords,
            pageSlug: page.slug,
            sectionId: section.id,
            target: { kind: "contentItem", contentType: ct.name, itemIndex: i },
            aspect: ASPECTS.contentThumb,
            prompt: `${truncate(keywords.join(", "), 160)}. thumbnail illustration, ${styleHint(spec)}`,
            imageQuery: query,
            alt: truncate(titleVal, 120),
            contentHash: hashOf(["content-list", design, ct.name, String(i), keywords.join(","), query ?? ""]),
          });
        });
      }
    }
  }
  return slots;
}

/** Priority for the per-build budget: hero first, then gallery, then thumbs. */
export function slotPriority(slot: ImageSlot): number {
  switch (slot.slotType) {
    case "hero": return 0;
    case "gallery": return 1;
    default: return 2;
  }
}
