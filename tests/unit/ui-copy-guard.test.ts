// UI copy guard (roadmap V7 «i18n completion»): the platform UI is bilingual
// through the src/i18n dictionaries — hardcoded Persian must never creep back
// into components or pages. This test scans the UI source tree for Persian
// letters outside the allowlist (the locale switcher's native "فارسی" label
// and the dictionaries themselves). Persian DIGITS (۰-۹) are legal — they are
// Intl number rendering, not copy.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOTS = ["src/components", "src/app"];
const ALLOWLIST = ["src/components/locale-switcher.tsx", "src/components/logo.tsx", "src/i18n"];

// Persian/Arabic LETTERS only — excludes Arabic-Indic (۰۶۶x) and Extended
// (۰۶Fx) digit ranges so Intl digit rendering stays allowed.
const FA_LETTER_RE = /[\u0620-\u064A\u066E-\u06D3\u06FA-\u06FF]/;

function walkTsFiles(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walkTsFiles(full));
    else if (/\.(tsx|ts)$/.test(name)) out.push(full);
  }
  return out;
}

function isAllowlisted(rel: string): boolean {
  return ALLOWLIST.some((a) => rel === a || rel.startsWith(a + "/") || rel === a.replace(/\/$/, ""));
}

test("UI sources carry no hardcoded Persian copy outside the allowlist", () => {
  const offenders: string[] = [];
  for (const root of ROOTS) {
    for (const file of walkTsFiles(root)) {
      const rel = relative(".", file).replace(/\\/g, "/");
      if (isAllowlisted(rel)) continue;
      const text = readFileSync(file, "utf8");
      const line = text.split("\n").findIndex((l) => FA_LETTER_RE.test(l));
      if (line >= 0) offenders.push(`${rel}:${line + 1}`);
    }
  }
  assert.deepEqual(
    offenders,
    [],
    `Hardcoded Persian found in UI sources (use src/i18n dictionaries instead):\n${offenders.join("\n")}`
  );
});

test("the allowlist itself stays minimal and real (no dead entries)", () => {
  for (const entry of ALLOWLIST.filter((a) => !a.startsWith("src/i18n"))) {
    assert.ok(statSync(entry, { throwIfNoEntry: false }), `stale allowlist entry: ${entry}`);
    assert.match(readFileSync(entry, "utf8"), /[\u0620-\u064A\u066E-\u06D3\u06FA-\u06FF]/, `${entry} no longer contains Persian — remove it from the allowlist`);
  }
});
