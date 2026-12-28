// SLOP LINT — static, machine-checkable design-quality gate for bundles.
//
// The build prompts carry the DESIGN FLOOR (ai-gateway/prompts.ts), but
// prompts drift — models fall back into trained defaults. This module is the
// deterministic backstop (the sloplint idea from nutlope/hallmark, MIT, and
// the "signs of slop" checklist from heydamir/unslop, CC BY 4.0): a pure
// static analysis of the generated CSS and HTML that names every AI tell it
// can prove from source. Findings feed ONE bounded DESIGN POLISH round in the
// build runners (the same repair-issues channel the VERIFY gate uses) and are
// recorded in the build result — they never silently pass.
//
// Deliberately conservative: every check must be provable from static source
// (no "looks generic" heuristics). False positives cost a wasted repair call.

export type SloplintSeverity = "floor" | "reflex";

export type SloplintFinding = {
  /** Stable machine code (tests + resultJson grouping). */
  code: string;
  severity: SloplintSeverity;
  /** What was found (with the offending snippet, trimmed). */
  message: string;
  /** The fix, phrased as a repair instruction for the build agent. */
  fix: string;
};

// ---------- color helpers ----------

const PURPLES = ["#8b5cf6", "#a855f7", "#7c3aed", "#6d28d9", "#9333ea", "#c026d3", "#d946ef", "#a78bfa", "#7e22ce"];
const BLUES = ["#3b82f6", "#60a5fa", "#2563eb", "#1d4ed8", "#0ea5e9", "#38bdf8", "#6366f1", "#4f46e5", "#0284c7"];
const PINKS = ["#ec4899", "#f472b6", "#db2777", "#f0abfc", "#e879f9"];

function hexesIn(text: string): string[] {
  return (text.match(/#[0-9a-f]{6}\b/gi) ?? []).map((h) => h.toLowerCase());
}

function hasAny(hexes: string[], list: string[]): string | null {
  for (const h of hexes) if (list.includes(h)) return h;
  return null;
}

/** Is this rgb()/rgba() color chromatic (channels differ meaningfully)? */
function isChromaticRgb(color: string): boolean {
  const m = color.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (!m) return false;
  const [r, g, b] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return max - min > 24 && max > 40; // saturated and not near-black
}

// ---------- CSS lint ----------

/** Lint one stylesheet for provable AI-tell violations. */
export function lintCss(css: string): SloplintFinding[] {
  const findings: SloplintFinding[] = [];
  if (!css) return findings;

  // Gradient text (floor): background-clip:text with a background image.
  if (/(?:-\w+-)?background-clip\s*:\s*text/i.test(css) && /(background(?:-image)?\s*:[^;]*gradient|background\s*:[^;]*gradient)/i.test(css)) {
    findings.push({
      code: "gradient-text",
      severity: "floor",
      message: "gradient text (background-clip:text over a gradient background)",
      fix: "set the text in one solid color from the token ramp — hierarchy comes from size and weight, not fills",
    });
  }

  // Purple↔blue and purple↔pink gradients (floor — the canonical AI tell).
  for (const g of css.match(/gradient\([^;]*?\)/gi) ?? []) {
    const hexes = hexesIn(g);
    const purple = hasAny(hexes, PURPLES);
    const blue = hasAny(hexes, BLUES);
    const pink = hasAny(hexes, PINKS);
    if (purple && (blue || pink)) {
      findings.push({
        code: "purple-gradient",
        severity: "floor",
        message: `purple-to-${blue ? "blue" : "pink"} gradient in \`${g.slice(0, 80)}\``,
        fix: "replace with one solid token color or a single-hue surface step — hue-jump gradients are the primary AI-generated look",
      });
      break; // one report per stylesheet is enough for the repair round
    }
  }

  // transition: all (floor — jank + fights per-property motion budgets).
  if (/transition\s*:\s*all(?![\w-])/i.test(css)) {
    findings.push({
      code: "transition-all",
      severity: "floor",
      message: "transition: all",
      fix: "transition only the properties that actually change — color, background-color, border-color, opacity, transform",
    });
  }

  // Layout-property animations (floor — they stutter on real devices).
  // Parse the transition VALUE: only a layout prop in the PROPERTY position
  // (first token of a comma part) counts — `border-top:` inside some other
  // declaration later in the rule must not fire this.
  const LAYOUT_PROP = /^(?:width|height|top|left|right|bottom|margin|padding)(?:-(?:top|bottom|left|right|inline|block|x|y))?$/;
  const transitionTargets = (value: string): boolean =>
    value
      .split(",")
      .map((part) => part.trim().split(/\s+/)[0]?.toLowerCase() ?? "")
      .some((token) => LAYOUT_PROP.test(token) || token.startsWith("margin-") || token.startsWith("padding-"));
  for (const m of css.matchAll(/(?:^|[{;\s])transition\s*:\s*([^;{}]*)/gi)) {
    if (transitionTargets(m[1])) {
      findings.push({
        code: "animate-layout-props",
        severity: "floor",
        message: `transition targets layout properties ("${m[1].trim().slice(0, 40)}")`,
        fix: "animate only transform and opacity; layout changes stay instant",
      });
      break;
    }
  }
  for (const m of css.matchAll(/transition-property\s*:\s*([^;{}]*)/gi)) {
    if (transitionTargets(m[1])) {
      findings.push({
        code: "animate-layout-props",
        severity: "floor",
        message: `transition-property targets layout properties ("${m[1].trim().slice(0, 40)}")`,
        fix: "animate only transform and opacity; layout changes stay instant",
      });
      break;
    }
  }
  for (const kf of css.match(/@keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})+[^{}]*\}/gi) ?? []) {
    // Declaration-position only: {top: / ;margin: — not "border-top:" mid-value.
    if (/[{;]\s*(?:width|height|top|left|right|bottom|margin(?:-\w+)?|padding(?:-\w+)?)\s*:/.test(kf)) {
      findings.push({
        code: "keyframe-layout-props",
        severity: "reflex",
        message: "@keyframes animates layout properties",
        fix: "redraw the animation with transform (translate/scale) and opacity only",
      });
      break;
    }
  }

  // Chromatic zero-offset glow shadows (reflex — the "glowing UI" tell).
  for (const m of css.matchAll(/box-shadow\s*:\s*([^;]+);/gi)) {
    const shadow = m[1];
    const zeroOffset = /^\s*0(?:px)?\s+0(?:px)?\b/.test(shadow.trim());
    const chromatic =
      hasAny(hexesIn(shadow), [...PURPLES, ...BLUES, ...PINKS]) !== null ||
      (shadow.includes("rgb") && isChromaticRgb(shadow));
    if (zeroOffset && chromatic) {
      findings.push({
        code: "glow-shadow",
        severity: "reflex",
        message: `colored zero-offset glow shadow \`${shadow.trim().slice(0, 60)}\``,
        fix: "remove the glow — elevation comes from surface steps and hairline borders, shadows stay neutral with an offset",
      });
      break;
    }
  }

  // Tracked uppercase labels (reflex — the eyebrow/military-caption tell).
  const ruleRe = /([^{}]+)\{([^{}]*)\}/g;
  for (const m of css.matchAll(ruleRe)) {
    const body = m[2];
    if (/text-transform\s*:\s*uppercase/i.test(body) && /letter-spacing\s*:\s*(?:0?\.[1-9]\d*|[1-9]\d*(?:\.\d+)?)(?:px|em|rem)/i.test(body)) {
      findings.push({
        code: "tracked-caps-label",
        severity: "reflex",
        message: `uppercase + letter-spaced label style on \`${m[1].trim().slice(0, 60)}\``,
        fix: "labels use the body font, sentence case, untracked, one step smaller — tracked capitals read as template chrome",
      });
      break;
    }
  }

  // 100vw / 100vh (reflex — overflow + mobile URL-bar jumps).
  if (/[^-\w]100vw\b/.test(css)) {
    findings.push({
      code: "vw-usage",
      severity: "reflex",
      message: "100vw sizing (guaranteed horizontal overflow with scrollbars)",
      fix: "size to the container (100%) and clip page overflow with overflow-x:clip on html,body",
    });
  }
  if (/(?:min-height|height)\s*:\s*100vh\b/.test(css)) {
    findings.push({
      code: "vh-hero",
      severity: "reflex",
      message: "100vh hero/section height (jumps on mobile URL-bar collapse)",
      fix: "use min-height:100dvh (or svh) so the hero fits the visible viewport",
    });
  }

  return findings;
}

// ---------- HTML lint ----------

// Extended_Pictographic covers emoji + the sparkle set; the check mark U+2713
// and typographic dingbats are NOT in it, so honest list markers survive.
const EMOJI_RE = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{2728}\u{2764}\u{2705}\u{274C}]/u;
const HYPE_RE = /\b(supercharge|seamless(?:ly)?|revolutioniz(?:e|ing)|game-?changing|unlock(?:ing)?)\b/i;
const PROOF_RE = /\b(?:trusted|loved|chosen)\s+by\s+[\d.,]+\s*(?:\+|k\b|,\d{3})/i;

function textOf(html: string, tag: string): string[] {
  const out: string[] = [];
  for (const m of html.matchAll(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, "gi"))) {
    out.push(m[1].replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim());
  }
  return out;
}

function interactiveText(html: string): string[] {
  return [
    ...textOf(html, "button"),
    ...(html.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/gi) ?? []).map((m) => m[1].replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim()),
  ];
}

/** Lint one generated page document. */
export function lintHtml(html: string): SloplintFinding[] {
  const findings: SloplintFinding[] = [];
  if (!html) return findings;

  // Emoji/sparkles as icons or decoration in headings, buttons, CTAs (floor).
  const emojiSpots: string[] = [];
  for (const tag of ["h1", "h2", "h3", "button"]) {
    for (const text of textOf(html, tag)) {
      if (EMOJI_RE.test(text)) emojiSpots.push(`<${tag}> "${text.slice(0, 40)}"`);
    }
  }
  if (emojiSpots.length) {
    findings.push({
      code: "emoji-icon",
      severity: "floor",
      message: `emoji used as icon/decoration in ${emojiSpots.slice(0, 3).join(", ")}`,
      fix: "remove every emoji from headings, buttons and labels — if an icon is needed, use one inline SVG line icon colored like the text",
    });
  }

  // Gradient text inline styles (floor — same as the CSS rule).
  if (/(?:-\w+-)?background-clip\s*:\s*text/i.test(html) && /style\s*=\s*["'][^"']*gradient/i.test(html)) {
    findings.push({
      code: "gradient-text",
      severity: "floor",
      message: "inline gradient text (background-clip:text in a style attribute)",
      fix: "solid token color for all text — no gradient fills on type",
    });
  }

  // Hype words in headings/CTAs (reflex).
  const hypeSpots: string[] = [];
  for (const text of [...textOf(html, "h1"), ...textOf(html, "h2"), ...interactiveText(html)]) {
    const m = text.match(HYPE_RE);
    if (m) hypeSpots.push(`"${m[0]}" in "${text.slice(0, 50)}"`);
  }
  if (hypeSpots.length) {
    findings.push({
      code: "hype-copy",
      severity: "reflex",
      message: `hype wording in headings/CTAs: ${hypeSpots.slice(0, 2).join("; ")}`,
      fix: "rewrite in plain words — the headline says what THIS business does and for whom; CTAs are specific verbs",
    });
  }

  // Invented social-proof counts (reflex — TRUTH RULES backstop).
  const proof = html.replace(/<[^>]*>/g, " ").match(PROOF_RE);
  if (proof) {
    findings.push({
      code: "invented-proof",
      severity: "reflex",
      message: `unverifiable social-proof claim "${proof[0]}"`,
      fix: "remove the invented count — proof comes only from material the user provided (TRUTH RULES)",
    });
  }

  // Exclamation marks in interface copy — buttons and CTA links (reflex).
  const shout = interactiveText(html).find((t) => /!/.test(t));
  if (shout) {
    findings.push({
      code: "shouty-cta",
      severity: "reflex",
      message: `exclamation mark in interface copy: "${shout.slice(0, 50)}"`,
      fix: "interface text states, it never shouts — drop every exclamation mark from buttons and links",
    });
  }

  // Looping/bouncy utility classes (reflex).
  if (/class="[^"]*\b(?:animate-pulse|animate-ping|animate-bounce)\b/.test(html)) {
    findings.push({
      code: "looping-motion",
      severity: "reflex",
      message: "looping pulse/ping/bounce animation classes on non-live content",
      fix: "static layout — motion only where it explains something (hover color/surface steps, one entrance fade)",
    });
  }

  return findings;
}

// ---------- site-level helpers ----------

export type SloplintReport = {
  css: SloplintFinding[];
  pages: Record<string, SloplintFinding[]>;
  /** Pages that carry at least one finding. */
  flaggedPages: string[];
  total: number;
};

/** Lint the whole bundle (shared stylesheet + every page). */
export function lintSite(css: string, pages: Record<string, string>): SloplintReport {
  const report: SloplintReport = { css: lintCss(css), pages: {}, flaggedPages: [], total: 0 };
  for (const [slug, html] of Object.entries(pages)) {
    const findings = lintHtml(html);
    if (findings.length > 0) {
      report.pages[slug] = findings;
      report.flaggedPages.push(slug);
    }
  }
  report.total = report.css.length + Object.values(report.pages).reduce((a, f) => a + f.length, 0);
  return report;
}

/** Repair instructions for one page's polish round (verify-channel format). */
export function slopRepairHints(findings: SloplintFinding[]): string[] {
  return findings.map((f) => `[${f.severity}] ${f.message} → ${f.fix}`);
}

/** Flat CSS findings phrased for page agents (they cannot regenerate the
 *  shared stylesheet — the hints tell them what to avoid inline). */
export function cssHintsForPages(cssFindings: SloplintFinding[]): string[] {
  return cssFindings.map((f) => `shared stylesheet: ${f.message} — compensate inline where this page is affected (${f.fix})`);
}
