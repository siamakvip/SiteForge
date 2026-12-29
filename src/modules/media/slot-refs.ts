// Slot-ref contract for the NEW engines' page agents (roadmap V2).
//
// Pages no longer wait for images: while the image pipeline runs IN PARALLEL
// with the page agents, each page references the image slots it needs via an
// opaque slot ref — `sf-media:slot:<slotKey>` — inside a plain <img src>.
// After both finish, the build resolves every slot ref to the real asset URL
// (READY MediaAsset by slotKey) and strips any unresolved <img> so the page
// degrades to its gradient instead of showing a broken image.
//
// Pure module (no DB): the caller supplies the slotKey → URL map, which keeps
// the resolution trivially unit-testable and DB-agnostic.

const SLOT_REF_RE = /src=(["'])sf-media:slot:([^"']+)\1/g;

/** The opaque ref string a page uses to reference one image slot. */
export function slotRefOf(slotKey: string): string {
  return `sf-media:slot:${slotKey}`;
}

/** Prompt-facing descriptor of one image slot (passed to the page agents). */
export type StaticSlotRefInfo = {
  /** `sf-media:slot:<slotKey>` — the exact string the page must use as src. */
  ref: string;
  alt: string;
  /** Aspect label, e.g. "16:9". */
  aspect: string;
};

/**
 * Resolve every slot ref in the HTML through `resolve` (slotKey → URL or null).
 * Resolved refs get their URL substituted; unresolved ones are removed by
 * dropping the whole <img> element (the platform gradient underneath shows).
 */
export function resolveSlotRefsInHtml(
  html: string,
  resolve: (slotKey: string) => string | null
): string {
  // Pass 1 — substitute resolvable refs (only inside the src attribute match,
  // so a ref mentioned in copy text is never rewritten).
  let out = html.replace(SLOT_REF_RE, (full, quote: string, key: string) => {
    const url = resolve(key);
    return url ? `src=${quote}${url}${quote}` : full;
  });
  // Pass 2 — remove <img> elements whose src still holds an unresolved slot ref.
  out = out.replace(/<img\b[^>]*\bsrc=(["'])sf-media:slot:[^"']*\1[^>]*>/gi, "");
  return out;
}

/** True when the HTML still contains any (unresolved) slot ref. */
export function hasUnresolvedSlotRefs(html: string): boolean {
  return /src=(["'])sf-media:slot:[^"']*\1/.test(html);
}
