// Unit tests for the MANAGEMENT ESSENTIALS increment (pure logic, no DB):
// - mock generator hero-variant weighting: split (the layout that carries the
//   real hero image slot) keeps a healthy share so image coverage stays high
// - image-slot wiring: a split-hero spec actually yields a hero slot
// - soft-delete visibility rule as encoded in helpers (badge/status surfaces
//   are checked in the e2e suite; here we pin the i18n + variant contracts)

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { generateSiteSpec, type Intake } from "../../src/modules/ai-gateway/mock/generate-site-spec";
import { sanitizeSpec } from "../../src/modules/ai-gateway/spec";
import { scanImageSlots } from "../../src/modules/media/slots";
import { en } from "../../src/i18n/en";
import { fa } from "../../src/i18n/fa";

function intake(name: string, over: Partial<Intake> = {}): Intake {
  return {
    siteName: name,
    businessType: "cafe",
    description: "Coffee first — management essentials unit test",
    audience: "Locals",
    pages: ["home", "about", "contact"],
    contentLocales: ["en"],
    domainMode: "SUBDOMAIN",
    theme: "light",
    ...over,
  };
}

describe("hero variant weighting (image coverage)", () => {
  it("split heroes keep a healthy share across many seeds", () => {
    const variants: Record<string, number> = { centered: 0, split: 0, minimal: 0 };
    const N = 60;
    for (let i = 0; i < N; i++) {
      const spec = sanitizeSpec(generateSiteSpec(intake(`Weighting ${i} — seed variety ${i * 37}`)));
      assert.ok(spec);
      const hero = spec.pages[0]?.sections.find((s) => s.type === "hero");
      const v = (hero?.variant ?? "centered") as keyof typeof variants;
      variants[v] = (variants[v] ?? 0) + 1;
    }
    // Weighted pick = 2/4 split, 1/4 centered, 1/4 minimal. With 60 samples the
    // split share must stay clearly dominant but not exclusive.
    assert.equal(variants.split + variants.centered + variants.minimal, N, "every spec has a hero");
    const splitShare = variants.split / N;
    assert.ok(splitShare >= 0.3, `split share too low: ${splitShare}`);
    assert.ok(splitShare <= 0.85, `split share suspiciously exclusive: ${splitShare}`);
    assert.ok(variants.centered > 0 && variants.minimal > 0, "variety preserved (centered + minimal both occur)");
  });

  it("every split hero yields a content-aware hero image slot", () => {
    let checked = 0;
    for (let i = 0; i < 30; i++) {
      const spec = sanitizeSpec(generateSiteSpec(intake(`Slots ${i} — seed ${i * 91}`)));
      assert.ok(spec);
      const hero = spec.pages[0]?.sections.find((s) => s.type === "hero");
      if ((hero?.variant ?? "centered") !== "split") continue;
      const slots = scanImageSlots(spec);
      const heroSlots = slots.filter((s) => s.slotType === "hero" && s.pageSlug === spec.pages[0]!.slug);
      assert.ok(heroSlots.length >= 1, "split hero must produce a hero image slot");
      assert.equal(heroSlots[0]!.target.kind, "sectionProp");
      checked++;
    }
    assert.ok(checked > 0, "sample set contained at least one split hero");
  });

  it("hero panel is visible on mobile too (no hidden md:block regression)", () => {
    // Guard the SfImage class change directly in the renderer source — cheap
    // but keeps a regression of the "no hero image on phones" complaint out.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fs = require("node:fs") as typeof import("node:fs");
    const src = fs.readFileSync(new URL("../../src/modules/runtime-engine/sections/hero.tsx", import.meta.url), "utf8");
    assert.ok(!src.includes("hidden min-h-[320px] md:block"), "mobile-hidden hero panel is gone");
    assert.ok(src.includes("mt-2 block min-h-[240px]"), "hero panel renders on mobile");
  });
});

describe("soft-delete i18n surfaces", () => {
  it("DELETED status is translatable in en + fa", () => {
    const enMap = en as Record<string, string>;
    const faMap = fa as Record<string, string>;
    assert.equal(enMap["status.DELETED"], "Deleted");
    assert.equal(faMap["status.DELETED"], "حذف‌شده");
    assert.ok(enMap["sites.deleteBody"].includes("admin can restore"));
    assert.ok(faMap["sites.deleteBody"].includes("مدیر بعداً می‌تواند آن را برگرداند"));
  });
});
