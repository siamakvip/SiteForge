// VERIFY gate types (ENGINE-PIVOT P4).
//
// The gate renders every bundle page headless at 360/768/1440 and records:
// console errors, uncaught exceptions, failed/blocked network requests,
// requests to FOREIGN origins, horizontal overflow and axe-core a11y
// violations. The report is stored per SiteVersion (verifyJson/verifyStatus)
// and a FAILED report blocks publishing (bundle/publish-service gate).

export const VERIFY_WIDTHS = [360, 768, 1440] as const;
export const VERIFY_GATE_VERSION = 1;

export type VerifyIssueKind =
  | "console" // console.error(...) during render
  | "pageerror" // uncaught exception
  | "request" // network request failed or HTTP >= 400 (same-origin)
  | "external" // request to a foreign origin (sanitize cannot see these)
  | "overflow" // horizontal scroll at a verified width
  | "image" // broken/placeholder <img> (empty src, leftover slot ref, failed decode)
  | "a11y"; // axe-core violation

/** axe impact scale — critical/serious block by default (see gate.ts). */
export type VerifySeverity = "critical" | "serious" | "moderate" | "minor";

export type VerifyIssue = {
  kind: VerifyIssueKind;
  severity: VerifySeverity;
  /** Human-readable one-liner (truncated — the report goes into jsonb). */
  message: string;
  /** Evidence: URL, axe rule id, CSS selector, console excerpt … */
  detail?: string;
};

export type VerifyWidthReport = {
  width: number;
  ok: boolean;
  issues: VerifyIssue[];
  /** Screenshot path relative to the app storage dir (evidence). */
  screenshot?: string;
};

export type VerifyA11ySummary = {
  id: string;
  impact: VerifySeverity;
  /** Number of DOM nodes affected. */
  nodes: number;
  help: string;
};

export type VerifyPageReport = {
  slug: string;
  ok: boolean;
  widths: VerifyWidthReport[];
  /** Unique axe violations aggregated across widths (deduped by rule id). */
  a11y: VerifyA11ySummary[];
};

export type VerifyCounts = {
  console: number;
  requests: number;
  external: number;
  overflow: number;
  a11y: number;
  images: number;
};

export type VerifyReport = {
  gateVersion: typeof VERIFY_GATE_VERSION;
  engine: string;
  widths: number[];
  startedAt: string;
  durationMs: number;
  /** Origin the pages were rendered from (no path/secret leakage). */
  base: string;
  pages: VerifyPageReport[];
  ok: boolean;
  counts: VerifyCounts;
  /** Set when the gate could not run at all (Plesk without a browser …). */
  skippedReason?: string;
};

export type VerifyStatus = "PASSED" | "FAILED" | "SKIPPED";

/** Compact summary for the build log / publish error — no full jsonb dump. */
export function verifySummaryLine(report: VerifyReport): string {
  if (report.skippedReason) return `VERIFY SKIPPED — ${report.skippedReason}`;
  const c = report.counts;
  const bad = report.pages.filter((p) => !p.ok).map((p) => p.slug);
  return report.ok
    ? `VERIFY PASSED — ${report.pages.length} pages @ ${report.widths.join("/")}px`
    : `VERIFY FAILED — console:${c.console} requests:${c.requests} external:${c.external} overflow:${c.overflow} images:${c.images} a11y:${c.a11y} — pages: ${bad.join(", ") || "n/a"}`;
}
