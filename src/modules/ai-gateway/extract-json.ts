// Tolerant JSON extraction for LLM output.
//
// Models routinely wrap JSON in markdown code fences (```json ... ```), prepend
// prose ("Here is your plan:"), or answer in plain markdown that happens to
// embed one balanced JSON object. This helper digs the JSON out instead of
// failing on the first non-JSON character like a raw JSON.parse would.

/**
 * Extract and parse the first JSON value found in `text`.
 * Candidates tried in order:
 *   1. content of a markdown code fence (```json ... ``` or ``` ... ```),
 *      including an unterminated trailing fence
 *   2. the whole trimmed text (plain JSON)
 *   3. the first balanced top-level `{ ... }` block (string/escape aware)
 * Returns the parsed value, or null when nothing parses.
 */
export function extractJson(text: string): unknown | null {
  if (typeof text !== "string") return null;
  const trimmed = text.trim();
  if (!trimmed) return null;

  const candidates: string[] = [];

  // 1) fenced block(s)
  const fence = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed);
  if (fence?.[1]) candidates.push(fence[1].trim());
  // Unterminated fence (model forgot the closing ```) — still try the body.
  const openFence = /^```(?:json)?\s*([\s\S]+)$/i.exec(trimmed);
  if (openFence?.[1]) candidates.push(openFence[1].trim());

  // 2) raw text as-is
  candidates.push(trimmed);

  // 3) first balanced top-level object embedded in prose/markdown
  const embedded = firstBalancedObject(trimmed);
  if (embedded) candidates.push(embedded);

  for (const candidate of candidates) {
    if (!candidate) continue;
    try {
      const value = JSON.parse(candidate) as unknown;
      if (isJsonPresentable(value)) return value;
    } catch {
      // try the next candidate
    }
  }
  return null;
}

/** JSON.parse(null)/scalars are technically valid JSON but useless for specs/diffs. */
function isJsonPresentable(value: unknown): boolean {
  return typeof value === "object" && value !== null;
}

/**
 * Return the substring of the FIRST balanced top-level `{...}` block in `text`,
 * ignoring braces inside double-quoted strings and honoring backslash escapes.
 * Returns null when no balanced object exists.
 */
export function firstBalancedObject(text: string): string | null {
  const start = text.indexOf("{");
  if (start === -1) return null;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
    } else if (ch === "{") {
      depth++;
    } else if (ch === "}") {
      depth--;
      if (depth === 0) return text.slice(start, i + 1);
    }
  }
  return null;
}
