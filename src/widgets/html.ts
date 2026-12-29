// Shared helpers for the controlled widget library (ENGINE-PIVOT §3).
// Widget HTML is PLATFORM-generated at serve time, but its props originate
// from model output (blueprint.widgets[].props) — everything is validated by
// the per-widget contract AND escaped here. Never interpolate raw props.

const ESC: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escapeHtml(v: unknown): string {
  return String(v ?? "").replace(/[&<>"']/g, (c) => ESC[c]);
}

/** Trim + clamp a string prop; non-strings collapse to undefined. */
export function strProp(raw: unknown, maxLen: number): string | undefined {
  if (typeof raw !== "string") return undefined;
  const v = raw.trim().slice(0, maxLen);
  return v.length > 0 ? v : undefined;
}

/** Only platform media paths may be used as widget image sources — a data or
 *  relative URL is dropped by the validator, so the renderer falls back to a
 *  gradient (the sanitizer would strip anything else anyway). */
export function mediaPathProp(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  return /^\/api\/media\/[A-Za-z0-9_-]+$/.test(raw.trim()) ? raw.trim() : undefined;
}

export function clampInt(raw: unknown, min: number, max: number, fallback: number): number {
  const n = typeof raw === "number" ? Math.round(raw) : Number.parseInt(String(raw ?? ""), 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function boolProp(raw: unknown, fallback: boolean): boolean {
  return typeof raw === "boolean" ? raw : fallback;
}
