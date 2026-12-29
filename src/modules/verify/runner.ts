// VERIFY gate runner (ENGINE-PIVOT P4) — the headless half of the gate.
//
// Renders each bundle page at 360/768/1440 with Playwright (chromium):
//   - console.error / uncaught exceptions        → issues
//   - aborted / >= 400 same-origin requests      → issues (benign probes
//     ignored, see gate.ts)
//   - ANY cross-origin http(s) request           → issue — this is the
//     runtime enforcement of "no foreign fetch" that the static sanitizer
//     cannot see (bundle/sanitize.ts §5 note)
//   - horizontal overflow via scrollWidth probe  → issue (standard §5)
//   - axe-core full page scan                    → violations (impact decides)
// Screenshots land under <app>/storage/verify/<jobId>/ (gitignored) and the
// paths are recorded in the report.
//
// Degradation contract: Playwright/chromium missing (Plesk `next start`
// runtime) → SKIPPED with a reason — never a build failure. The gate is
// mandatory wherever the browser is installed (dev, CI, verify smokes).

import { mkdirSync, readFileSync } from "fs";
import { join, resolve } from "path";
import { gateConfigFromEnv, decideReport, requestIsBenign, externalAllowlist, isAllowedExternal, a11yIgnoreRules } from "./gate";
import {
  VERIFY_WIDTHS,
  VERIFY_GATE_VERSION,
  verifySummaryLine,
  type VerifyIssue,
  type VerifyPageReport,
  type VerifyReport,
  type VerifySeverity,
  type VerifyWidthReport,
} from "./types";

const NAV_TIMEOUT_MS = 20_000;
const SETTLE_MS = 600;
const MSG_LIMIT = 220;

export type VerifyTarget = { slug: string; url: string };

export type VerifyRunResult =
  | { status: "PASSED" | "FAILED"; report: VerifyReport; summary: string }
  | { status: "SKIPPED"; reason: string; summary: string };

function trunc(s: string): string {
  return s.length > MSG_LIMIT ? `${s.slice(0, MSG_LIMIT - 1)}…` : s;
}

// axe-core bundle, loaded lazily from the app's own node_modules (the runner
// must stay importable on machines without axe installed → SKIPPED path).
// NOTE: direct file read — createRequire is unreliable inside the bundled
// Next server (webpack shims the "module" builtin).
let cachedAxe: string | null = null;
let axeLoadError = "";
function axeSource(): string | null {
  if (cachedAxe !== null) return cachedAxe || null;
  try {
    cachedAxe = readFileSync(
      join(process.cwd(), "node_modules", "axe-core", "axe.min.js"),
      "utf8"
    );
  } catch (e) {
    axeLoadError = e instanceof Error ? e.message : String(e);
    cachedAxe = "";
  }
  return cachedAxe || null;
}

function storageDir(jobId: string): string {
  const dir = resolve(process.cwd(), "storage", "verify", jobId);
  mkdirSync(dir, { recursive: true });
  return dir;
}

function relToCwd(p: string): string {
  return p.startsWith(process.cwd()) ? p.slice(process.cwd().length + 1) : p;
}

function originOf(url: string): string | null {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

function normalizeImpact(impact: string | undefined): VerifySeverity {
  return impact === "critical" || impact === "serious" || impact === "moderate" || impact === "minor"
    ? impact
    : "moderate";
}

type AxeViolation = { id: string; impact?: string; help: string; nodes: unknown[] };

/** Run the gate against absolute page URLs (usually platform preview routes). */
export async function runVerifyGate(opts: {
  engine: string;
  targets: VerifyTarget[];
  artifactsDir?: string;
  jobId: string;
}): Promise<VerifyRunResult> {
  const startedAt = new Date();
  const t0 = Date.now();

  if (process.env.VERIFY_DISABLED === "1") return skip("VERIFY_DISABLED=1");

  // ---- availability: playwright module + a launchable chromium -------------
  let chromium: (typeof import("playwright"))["chromium"] | null = null;
  try {
    ({ chromium } = await import("playwright"));
  } catch {
    return skip("playwright-not-installed");
  }
  let browser: import("playwright").Browser;
  try {
    browser = await chromium!.launch({ headless: true });
  } catch (e) {
    return skip(`browser-not-launched: ${trunc(e instanceof Error ? e.message : String(e))}`);
  }

  const config = gateConfigFromEnv();
  const allow = externalAllowlist();
  const ignoredRules = a11yIgnoreRules();
  const first = opts.targets[0];
  const base = first ? (originOf(first.url) ?? "") : "";
  const artifacts = opts.artifactsDir ?? storageDir(opts.jobId);
  const axe = axeSource();

  const pages: VerifyPageReport[] = [];
  let consoleCount = 0;
  let requestCount = 0;
  let externalCount = 0;
  let overflowCount = 0;
  let a11yCount = 0;
  let imageCount = 0;

  try {
    for (const target of opts.targets) {
      const widths: VerifyWidthReport[] = [];
      const a11yMap = new Map<string, { impact: VerifySeverity; nodes: number; help: string }>();

      for (const width of VERIFY_WIDTHS) {
        const issues: VerifyIssue[] = [];
        const context = await browser.newContext({ viewport: { width, height: 800 } });
        const page = await context.newPage();

        // Route-level shield: EVERY cross-origin http(s) request is aborted —
        // this is the runtime enforcement of the no-foreign-fetch rule (a
        // static check cannot see runtime fetch()) and it also keeps the
        // render deterministic (no hanging CDNs). Platform-owned origins are
        // aborted too but silently; foreign ones are recorded as issues.
        await context.route("**/*", (route) => {
          const url = route.request().url();
          if (!url.startsWith("http")) return route.continue();
          if (originOf(url) === base) return route.continue();
          if (!isAllowedExternal(url, allow)) {
            externalCount += 1;
            issues.push({
              kind: "external",
              severity: "critical",
              message: trunc(`request to foreign origin: ${url}`),
              detail: "blocked by the VERIFY gate",
            });
          }
          return route.abort();
        });

        page.on("console", (msg) => {
          if (msg.type() !== "error") return;
          // "Failed to load resource" is Chromium's network-layer log — the
          // URL-level issue is already recorded by the response/request
          // handlers below; keeping it here would double-count and let
          // platform chrome noise fail otherwise-clean pages.
          if (/^Failed to load resource/i.test(msg.text())) return;
          consoleCount += 1;
          issues.push({
            kind: "console",
            severity: "critical",
            message: trunc(`console.error: ${msg.text()}`),
          });
        });
        page.on("pageerror", (err) => {
          consoleCount += 1;
          issues.push({
            kind: "pageerror",
            severity: "critical",
            message: trunc(`uncaught exception: ${err.message}`),
          });
        });
        page.on("requestfailed", (req) => {
          const url = req.url();
          if (!url.startsWith("http")) return; // data:/blob: never hit the network
          if (originOf(url) !== base) return; // foreign requests handled by the route shield
          const failure = req.failure()?.errorText ?? "failed";
          if (/favicon\.ico/i.test(url) && /ABORTED/i.test(failure)) return;
          if (requestIsBenign(url, undefined)) return; // platform chrome navigations (RSC prefetch, /login …)
          requestCount += 1;
          issues.push({
            kind: "request",
            severity: "critical",
            message: trunc(`request failed: ${url}`),
            detail: failure,
          });
        });
        page.on("response", (res) => {
          const url = res.url();
          if (!url.startsWith("http")) return;
          const status = res.status();
          if (status < 400) return;
          if (originOf(url) !== base) return; // foreign handled by the route shield
          if (requestIsBenign(url, status)) return;
          requestCount += 1;
          issues.push({ kind: "request", severity: "critical", message: trunc(`HTTP ${status}: ${url}`) });
        });

        let shot: string | undefined;
        try {
          await page.goto(target.url, { waitUntil: "load", timeout: NAV_TIMEOUT_MS });
          await page.waitForLoadState("networkidle", { timeout: 4_000 }).catch(() => undefined);
          await page.waitForTimeout(SETTLE_MS);

          // Horizontal overflow probe (agent standard §5: no horizontal scroll).
          const overflow = await page.evaluate(() => ({
            scroll: document.documentElement.scrollWidth,
            client: document.documentElement.clientWidth,
          }));
          if (overflow.scroll > overflow.client + 1) {
            overflowCount += 1;
            issues.push({
              kind: "overflow",
              severity: "critical",
              message: `horizontal overflow at ${width}px: scrollWidth ${overflow.scroll} > viewport ${overflow.client}`,
            });
          }

          // Broken/placeholder image probe (roadmap V2 acceptance: zero fake
          // image URLs). Flags empty/undefined srcs, leftover sf-media slot
          // refs, and images that failed to decode. Below-fold lazy images
          // are exempt (they load on scroll — naturalWidth is legitimately 0).
          // NOTE: the predicate is duplicated inside evaluate on purpose —
          // closures cannot cross the browser boundary; keep the two in sync
          // with isBrokenImageSrc in gate.ts (unit-tested).
          const brokenImages = await page.evaluate(() => {
            const brokenSrc = (src: string) =>
              !src ||
              src === "#" ||
              src === "undefined" ||
              src === "null" ||
              src.startsWith("sf-media:") ||
              /^data:image\/svg.*sf-media/.test(src);
            return Array.from(document.images ?? []).filter((img) => {
              const src = img.getAttribute("src") ?? "";
              if (brokenSrc(src)) return true;
              if (img.loading === "lazy") return false;
              return img.complete && img.naturalWidth === 0;
            }).length;
          });
          if (brokenImages > 0) {
            imageCount += brokenImages;
            issues.push({
              kind: "image",
              severity: "critical",
              message: `${brokenImages} broken/placeholder image(s) at ${width}px (empty src, leftover slot ref, or failed decode)`,
            });
          }

          // axe-core scan (quick check — impact severity decides blocking).
          if (axe) {
            try {
              await page.addScriptTag({ content: axe });
              const violations = await page.evaluate(async () => {
                const axeApi = (window as unknown as { axe?: { run: () => Promise<{ violations: AxeViolation[] }> } }).axe;
                if (!axeApi) return [];
                const res = await axeApi.run();
                return res.violations ?? [];
              });
              for (const v of violations) {
                const rawImpact = normalizeImpact(v.impact);
                const count = Array.isArray(v.nodes) ? v.nodes.length : 0;
                // Gradient-background limited rules (color-contrast …) are
                // recorded at minor so they surface in the report without
                // blocking — see gate.a11yIgnoreRules.
                const impact: VerifySeverity = ignoredRules.includes(v.id) ? "minor" : rawImpact;
                a11yCount += count;
                issues.push({
                  kind: "a11y",
                  severity: impact,
                  message: trunc(`axe ${v.id} (${rawImpact}${ignoredRules.includes(v.id) ? ", recorded" : ""}): ${v.help} — ${count} node(s)`),
                });
                const prev = a11yMap.get(v.id);
                a11yMap.set(v.id, { impact, nodes: (prev?.nodes ?? 0) + count, help: v.help });
              }
            } catch (e) {
              issues.push({
                kind: "a11y",
                severity: "minor",
                message: trunc(`axe scan unavailable: ${e instanceof Error ? e.message : String(e)}`),
              });
            }
          } else {
            issues.push({
              kind: "a11y",
              severity: "minor",
              message: trunc(`axe-core could not be loaded — a11y scan skipped (${trunc(axeLoadError)})`),
            });
          }

          const shotPath = join(artifacts, `${target.slug}-${width}.png`);
          await page.screenshot({ path: shotPath, fullPage: false }).catch(() => undefined);
          shot = relToCwd(shotPath);
        } catch (e) {
          issues.push({
            kind: "request",
            severity: "critical",
            message: trunc(`page failed to render: ${e instanceof Error ? e.message : String(e)}`),
          });
        } finally {
          await context.close().catch(() => undefined);
        }

        widths.push({ width, ok: true, issues, screenshot: shot });
      }

      pages.push({
        slug: target.slug,
        ok: true,
        widths,
        a11y: [...a11yMap.entries()].map(([id, v]) => ({ id, ...v })),
      });
    }
  } finally {
    await browser.close().catch(() => undefined);
  }

  const report: VerifyReport = {
    gateVersion: VERIFY_GATE_VERSION,
    engine: opts.engine,
    widths: [...VERIFY_WIDTHS],
    startedAt: startedAt.toISOString(),
    durationMs: Date.now() - t0,
    base,
    pages,
    ok: true,
    counts: {
      console: consoleCount,
      requests: requestCount,
      external: externalCount,
      overflow: overflowCount,
      a11y: a11yCount,
      images: imageCount,
    },
  };
  decideReport(report, config);
  const summary = verifySummaryLine(report);
  return { status: report.ok ? "PASSED" : "FAILED", report, summary };
}

function skip(reason: string): VerifyRunResult {
  const summary = verifySummaryLine({ skippedReason: reason } as VerifyReport);
  return { status: "SKIPPED", reason, summary };
}
