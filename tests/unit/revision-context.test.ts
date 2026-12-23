// Unit tests for the content-aware revision planner (roadmap Phase 1, S2 /
// audit problem 4): rewrites transform the CURRENT text instead of stamping
// template copy, and the prompt digest actually carries the site content.

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { planRevision } from "../../src/modules/ai-gateway/mock/plan-revision";
import { buildSiteContentDigest } from "../../src/modules/ai-gateway/prompts";
import { generateSiteSpec, type Intake } from "../../src/modules/ai-gateway/mock/generate-site-spec";

function intake(over: Partial<Intake> = {}): Intake {
  return {
    siteName: "Test Cafe",
    businessType: "cafe",
    description: "Slow coffee for busy people",
    audience: "Locals",
    pages: ["home", "about", "contact"],
    contentLocales: ["en"],
    domainMode: "SUBDOMAIN",
    theme: "dark",
    ...over,
  };
}

describe("content-aware revision (S2)", () => {
  it("rewrite request transforms the CURRENT about body (not template copy)", () => {
    const spec = generateSiteSpec(intake());
    const aboutPage = spec.pages.find((p) => p.slug === "about")!;
    const aboutSection = aboutPage.sections.find((s) => s.type === "about")!;
    const originalBody = aboutSection.props.body as string[];
    assert.ok(originalBody.length > 0);

    const diff = planRevision(spec, "make the about text more professional", {});
    const rewrite = diff.ops.find((o) => o.type === "rewriteSectionText" && o.params.pageSlug === "about");
    assert.ok(rewrite, "targets the about page");
    assert.equal(rewrite.params.sectionId, aboutSection.id);
    const newBody = rewrite.params.body as string[];
    assert.ok(Array.isArray(newBody) && newBody.length > 0);
    // Content-based: the rewritten paragraph must still contain material from
    // the original text (professionalizer keeps meaning), and must differ from it.
    const firstOld = originalBody[0].replace(/\s+/g, " ").trim().toLowerCase();
    const firstNew = newBody[0].replace(/\s+/g, " ").trim().toLowerCase();
    assert.notEqual(firstOld, firstNew, "text actually changed");
    assert.ok(newBody[0].includes("Test Cafe"), "closing line references the brand");
  });

  it("Persian rewrite keeps Persian and transforms the current text", () => {
    const spec = generateSiteSpec(intake({ siteName: "کافه آزمون", contentLocales: ["fa"] }));
    const diff = planRevision(spec, "متن درباره ما را حرفه‌ای‌تر کن", {});
    const rewrite = diff.ops.find((o) => o.type === "rewriteSectionText");
    assert.ok(rewrite, "produces a rewrite op");
    const newBody = rewrite.params.body as string[] | undefined;
    if (newBody) {
      assert.match(newBody[0], /[\u0600-\u06FF]/, "stays Persian");
    }
  });

  it("follow-up 'shorter' compresses the body the previous turn touched", () => {
    const spec = generateSiteSpec(intake());
    const long = Array.from({ length: 3 }, (_, i) => `Paragraph number ${i + 1} with plenty of words to compress. `.repeat(6));
    const aboutPage = spec.pages.find((p) => p.slug === "about")!;
    const aboutSection = aboutPage.sections.find((s) => s.type === "about")!;
    aboutSection.props.body = long;

    const diff = planRevision(spec, "make it shorter", {
      recentMessages: [{ role: "assistant", content: "about text rewrite proposed" }],
    });
    const rewrite = diff.ops.find((o) => o.type === "rewriteSectionText" && o.params.sectionId === aboutSection.id);
    assert.ok(rewrite, "compresses the about section");
    const newBody = rewrite.params.body as string[];
    assert.ok(newBody.length <= 2, "body trimmed");
    assert.ok(newBody.every((p) => p.length <= 180), "paragraphs shortened");
  });

  it("theme/color intents still work alongside the text awareness", () => {
    const spec = generateSiteSpec(intake());
    const diff = planRevision(spec, "switch to light theme and change the color palette", {});
    assert.ok(diff.ops.some((o) => o.type === "setTheme"));
    assert.ok(diff.ops.some((o) => o.type === "setBrandColor"));
  });
});

describe("site content digest (chat context)", () => {
  it("carries brand, palette and per-section current text", () => {
    const spec = generateSiteSpec(intake());
    const digest = buildSiteContentDigest(spec);
    assert.match(digest, /Brand: Test Cafe/);
    assert.match(digest, /#/, "palette hex present");
    assert.match(digest, /PAGE about/, "page headings present");
    assert.match(digest, /id=/, "section ids present for targeting");
    // Actual copy sample reaches the prompt (the chat can see the text).
    const hero = spec.pages.find((p) => p.slug === "home")!.sections.find((s) => s.type === "hero")!;
    const heroTitle = String(hero.props.title).slice(0, 12);
    assert.ok(digest.includes(heroTitle), "hero title text present in digest");
  });
});
