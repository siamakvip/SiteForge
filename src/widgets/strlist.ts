// Plain string-list prop normalizer (roadmap V6 — Visual Editor).
//
// Shared by the widget/section schema validators: a "stringlist" field holds
// a bounded array of short, non-empty strings (badges, paragraph lists, plan
// feature bullets). Accepts either an array of scalars or one big string
// (split on newlines — the editor edits it one-item-per-line). Never throws;
// invalid entries are dropped silently, so the output is always safe.

const entry = (raw: unknown, maxLen: number): string | undefined => {
  if (typeof raw !== "string" && typeof raw !== "number" && typeof raw !== "boolean") return undefined;
  const v = String(raw).replace(/[\r\n]+/g, " ").trim().slice(0, maxLen);
  return v.length > 0 ? v : undefined;
};

/** Normalize an unknown value into a string[] (possibly empty). */
export function strListProp(raw: unknown, maxLen = 200, maxEntries = 12): string[] {
  let source: unknown[];
  if (Array.isArray(raw)) source = raw;
  else if (typeof raw === "string") source = raw.split(/\r?\n/);
  else return [];
  const out: string[] = [];
  for (const item of source) {
    if (out.length >= maxEntries) break;
    const v = entry(item, maxLen);
    if (v !== undefined) out.push(v);
  }
  return out;
}
