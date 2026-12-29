// VERIFY gate decision logic (ENGINE-PIVOT P4) — pure functions, no browser.
//
// Blocking rules (a single hit fails the page → fails the gate):
//   console / pageerror            → critical
//   request failed / HTTP >= 400   → critical (small denylist of benign
//                                    probes, see BENIGN_REQUESTS)
//   request to a FOREIGN origin    → critical (the runtime check the static
//                                    sanitizer cannot do — sanitize.ts §5)
//   horizontal overflow @ any width → critical (agent standard §5)
//   axe violation impact >= failOn  → that impact (default: serious)
// moderate/minor a11y violations are RECORDED but do not block (the pivot
// doc calls for a "quick a11y check"; WCAG AA enforcement stays configurable).

import type { VerifyIssue, VerifyReport, VerifySeverity, VerifyWidthReport } from "./types";

export type GateConfig = {
  /** Lowest axe impact that blocks (>= this severity blocks). */
  failOnA11y: VerifySeverity | "off";
};

const SEVERITY_ORDER: Record<VerifySeverity, number> = {
  minor: 1,
  moderate: 2,
  serious: 3,
  critical: 4,
};

export function gateConfigFromEnv(env: NodeJS.ProcessEnv = process.env): GateConfig {
  const raw = (env.VERIFY_A11Y_FAIL_ON ?? "serious").toLowerCase();
  return {
    failOnA11y:
      raw === "off" || raw === "critical" || raw === "serious" || raw === "moderate" || raw === "minor"
        ? (raw as GateConfig["failOnA11y"])
        : "serious",
  };
}

/**
 * axe rules recorded but never blocking (default: color-contrast — axe cannot
 * reliably evaluate text over CSS gradients, which the agent designs use
 * heavily; the report still surfaces it for human review). Extend/override
 * with VERIFY_A11Y_IGNORE="rule1,rule2".
 */
const DEFAULT_A11Y_IGNORED_RULES = ["color-contrast"];

export function a11yIgnoreRules(env: NodeJS.ProcessEnv = process.env): string[] {
  const extra = (env.VERIFY_A11Y_IGNORE ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return [...DEFAULT_A11Y_IGNORED_RULES, ...extra];
}

/**
 * Benign same-origin requests that must NOT fail the gate. The preview surface
 * probes optional platform features (auth/session, favicon) that legitimately
 * answer 401/404 for anonymous headless visitors — they are platform chrome,
 * not site defects. Everything else >= 400 blocks.
 */
const BENIGN_REQUESTS: { pattern: RegExp; status?: number[] }[] = [
  { pattern: /\/favicon\.ico$/i, status: [404] },
  { pattern: /\/api\/auth\//i, status: [401, 403] },
  // Platform chrome navigations on the preview surface: Next RSC prefetches
  // and the anonymous-session /login redirect fire on every preview page and
  // are platform-owned, not site defects.
  { pattern: /[?&]_rsc=/i },
  { pattern: /\/login(\?|$)/i },
];

export function requestIsBenign(url: string, status: number | undefined): boolean {
  return BENIGN_REQUESTS.some(
    (b) => b.pattern.test(url) && (b.status === undefined || (status !== undefined && b.status.includes(status)))
  );
}

/**
 * PLATFORM-owned external origins (root layout fonts). They fire on every
 * preview page regardless of the site, so they are not agent misbehavior —
 * agent documents themselves may NOT reference them (the build-time sanitizer
 * strips external <link>/<script>/@import from site code; this allowlist only
 * stops platform chrome from tripping the runtime gate). Extend via
 * VERIFY_EXTERNAL_ALLOWLIST="host1,host2".
 */
const DEFAULT_EXTERNAL_ALLOWLIST = ["fonts.googleapis.com", "fonts.gstatic.com", "cdn.jsdelivr.net"];

export function externalAllowlist(env: NodeJS.ProcessEnv = process.env): string[] {
  const extra = (env.VERIFY_EXTERNAL_ALLOWLIST ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return [...DEFAULT_EXTERNAL_ALLOWLIST, ...extra];
}

export function isAllowedExternal(url: string, allow: string[] = externalAllowlist()): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return allow.some((d) => host === d || host.endsWith(`.${d}`));
  } catch {
    return false;
  }
}

/** Does a single recorded issue block the page? (a11y uses the config) */
export function issueBlocks(issue: VerifyIssue, config: GateConfig): boolean {
  if (issue.kind !== "a11y") return true;
  if (config.failOnA11y === "off") return false;
  return SEVERITY_ORDER[issue.severity] >= SEVERITY_ORDER[config.failOnA11y];
}

export function widthReportOk(width: VerifyWidthReport, config: GateConfig): boolean {
  return width.issues.every((i) => !issueBlocks(i, config));
}

/** Aggregate decision for a full report (also recomputes report.ok). */
export function decideReport(report: VerifyReport, config: GateConfig = gateConfigFromEnv()): VerifyReport {
  let ok = true;
  for (const page of report.pages) {
    page.ok = page.widths.every((w) => widthReportOk(w, config));
    if (!page.ok) ok = false;
  }
  report.ok = ok;
  return report;
}

/** Structured per-page repair hints fed back to the build agent (§5.3). */
export function repairHints(report: VerifyReport, config: GateConfig = gateConfigFromEnv()): Record<string, string[]> {
  const hints: Record<string, string[]> = {};
  for (const page of report.pages) {
    const lines: string[] = [];
    for (const width of page.widths) {
      for (const issue of width.issues) {
        if (!issueBlocks(issue, config)) continue;
        const at = width.issues.length > 1 ? `[${width.width}px] ` : "";
        lines.push(`${at}${issue.message}${issue.detail ? ` — ${issue.detail}` : ""}`);
      }
    }
    if (lines.length) hints[page.slug] = [...new Set(lines)].slice(0, 12);
  }
  return hints;
}

/**
 * Broken/placeholder image src predicate (roadmap V2 acceptance: zero fake
 * image URLs reach a page). Used by the VERIFY broken-image probe — the
 * browser-side copy in runner.ts is an inlined duplicate (closures cannot
 * cross the Playwright boundary); keep the two in sync.
 */
export function isBrokenImageSrc(src: string | null | undefined): boolean {
  if (!src) return true;
  return (
    src === "#" ||
    src === "undefined" ||
    src === "null" ||
    src.startsWith("sf-media:") ||
    /^data:image\/svg.*sf-media/.test(src)
  );
}
