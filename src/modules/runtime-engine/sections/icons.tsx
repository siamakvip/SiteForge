// Tiny inline SVG icon set for generated sites (no external assets).
// Phase 1: expanded from 7 to 16 icons and pickIcon() assigns them by the
// item TITLE hash (not by index), so two feature sections never show the
// same icon sequence and an explicit item.icon always wins.

export function SectionIcon({ name }: { name?: string }) {
  const common = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (name) {
    case "shield": return <svg {...common}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>;
    case "heart": return <svg {...common}><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l8.8 8.9 8.8-8.9a5.5 5.5 0 0 0 0-7.8z" /></svg>;
    case "globe": return <svg {...common}><circle cx="12" cy="12" r="10" /><path d="M2 12h20M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20z" /></svg>;
    case "layers": return <svg {...common}><path d="M12 2 2 7l10 5 10-5-10-5z" /><path d="M2 17l10 5 10-5M2 12l10 5 10-5" /></svg>;
    case "star": return <svg {...common}><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1L12 2z" /></svg>;
    case "clock": return <svg {...common}><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>;
    case "zap": return <svg {...common}><path d="M13 2 3 14h7l-1 8 10-12h-7l1-8z" /></svg>;
    case "compass": return <svg {...common}><circle cx="12" cy="12" r="10" /><path d="m16 8-2.5 5.5L8 16l2.5-5.5L16 8z" /></svg>;
    case "leaf": return <svg {...common}><path d="M11 20A7 7 0 0 1 4 13c0-4 3-8 9-10 4 2 7 5 7 9a7 7 0 0 1-9 8z" /><path d="M12 22c0-6 2-10 6-14" /></svg>;
    case "message": return <svg {...common}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>;
    case "award": return <svg {...common}><circle cx="12" cy="9" r="6" /><path d="m8.5 14-1.5 8 5-3 5 3-1.5-8" /></svg>;
    case "target": return <svg {...common}><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="2" /></svg>;
    case "flame": return <svg {...common}><path d="M12 22c4 0 7-3 7-7 0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-3 3-5 5-5 8 0 4 3 7 7 7z" /></svg>;
    case "book": return <svg {...common}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V4H6.5A2.5 2.5 0 0 0 4 6.5z" /><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5" /></svg>;
    case "users": return <svg {...common}><circle cx="9" cy="8" r="4" /><path d="M2 21c0-4 3-6 7-6s7 2 7 6" /><path d="M16 3.5a4 4 0 0 1 0 9" /><path d="M18 15c3 .5 4 2.5 4 6" /></svg>;
    case "sparkles":
    default: return <svg {...common}><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" /><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z" /></svg>;
  }
}

/** Full assignable pool — deliberately NOT a fixed 7-icon rotation. */
export const ICON_POOL = [
  "sparkles", "shield", "globe", "heart", "star", "layers", "clock", "zap",
  "compass", "leaf", "message", "award", "target", "flame", "book", "users",
] as const;

/**
 * Deterministic icon for a feature item: explicit item.icon wins (if it is a
 * known name); otherwise the item title is hashed into the 16-icon pool, so
 * sequences differ between sections and sites instead of cycling by index.
 */
export function pickIcon(title: string, fallbackSeed = "", explicit?: unknown): string {
  if (typeof explicit === "string" && (ICON_POOL as readonly string[]).includes(explicit)) {
    return explicit;
  }
  const h = hashOf(title + "|" + fallbackSeed);
  return ICON_POOL[h % ICON_POOL.length];
}

// Local FNV-1a (kept tiny to avoid a circular import with the mock generator).
function hashOf(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
