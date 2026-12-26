// Unit tests for the Phase 2 image pipeline pure logic:
// - media ref contract (sf-media parsing)
// - slot scanning (hero split / gallery / content-list) + aspect rules
// - content-aware keyword/prompt derivation (EN + FA)
// - archetype detection
// - local SVG generator determinism + content sensitivity (S4 core)
// - openai size mapping + image validation rules

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { sanitizeSpec } from "../../src/modules/ai-gateway/spec";
import { rawSpecFixture } from "./fixtures";
import {
  isMediaRef,
  mediaRefOf,
  contentKeywords,
  scanImageSlots,
  ASPECTS,
  MIN_IMAGE_WIDTH,
} from "../../src/modules/media/slots";
import { detectArchetype, generateLocal, renderLocalSvg, openAiSize, validateImage } from "../../src/modules/media/generate";
import type { SiteSpec } from "../../src/modules/ai-gateway/spec";

function specFixture(): SiteSpec {
  const raw = rawSpecFixture() as Record<string, unknown>;
  // enrich fixture: split hero + gallery + content-list with an image field
  (raw.pages as Record<string, unknown>[])[0].sections = [
    { id: "hero-1", type: "hero", variant: "split", props: { title: "Great coffee", subtitle: "Roasted daily", imageQuery: "espresso machine closeup" } },
    {
      id: "gal-1",
      type: "gallery",
      variant: "mosaic",
      props: {
        title: "Gallery",
        items: [
          { caption: "Ember carrots" },
          { caption: "The pass at service" },
          { caption: "Cellar tour", image: "sf-media:abc1234567890" },
        ],
      },
    },
    {
      id: "cl-1",
      type: "content-list",
      props: { title: "Menu", contentType: "dishes" },
    },
  ];
  raw.contentTypes = [
    {
      name: "dishes",
      label: "Dishes",
      fields: [
        { name: "title", label: "Title", type: "text" },
        { name: "photo", label: "Photo", type: "image" },
      ],
      items: [
        { title: "Sourdough pizza", photo: "" },
        { title: "Tiramisu", photo: "sf-media:legacy999999999" },
      ],
    },
  ];
  const spec = sanitizeSpec(raw);
  assert.ok(spec, "fixture must sanitize");
  return spec;
}

describe("media ref contract", () => {
  it("accepts well-formed sf-media refs", () => {
    assert.equal(isMediaRef("sf-media:abc123XYZ_456"), false); // underscore not allowed
    assert.equal(isMediaRef("sf-media:abc123XYZ456"), true);
    assert.equal(isMediaRef("sf-media:cmx0abcd1234567890"), true);
  });

  it("rejects external URLs, junk and legacy labels", () => {
    assert.equal(isMediaRef("https://evil.example.com/x.png"), false);
    assert.equal(isMediaRef("http://localhost:3000/api/media/1"), false);
    assert.equal(isMediaRef("Ember carrots"), false);
    assert.equal(isMediaRef(""), false);
    assert.equal(isMediaRef(null), false);
    assert.equal(isMediaRef(42), false);
    // data: URIs must never render either
    assert.equal(isMediaRef("data:image/png;base64,AAAA"), false);
    assert.equal(mediaRefOf("sf-media:abc123XYZ456"), "sf-media:abc123XYZ456");
    assert.equal(mediaRefOf("anything"), null);
  });
});

describe("contentKeywords", () => {
  it("drops English stopwords and keeps topical words in order", () => {
    const kw = contentKeywords("The best coffee in town — we roast our own coffee beans daily");
    assert.ok(kw.includes("coffee"));
    assert.ok(!kw.includes("the"));
    assert.ok(!kw.includes("in"));
    assert.ok(!kw.includes("our"));
  });

  it("works for Persian text", () => {
    const kw = contentKeywords("کافه ما بهترین قهوه را با عشق برای شما آماده می‌کند");
    assert.ok(kw.includes("کافه"));
    assert.ok(kw.includes("قهوه"));
    assert.ok(!kw.includes("برای"));
    assert.ok(!kw.includes("ما"));
  });

  it("caps the keyword count", () => {
    const kw = contentKeywords("alpha beta gamma delta epsilon zeta eta theta", 3);
    assert.equal(kw.length, 3);
  });
});

describe("scanImageSlots", () => {
  it("finds hero split, gallery tiles and content-list thumbs", () => {
    const slots = scanImageSlots(specFixture());
    const kinds = slots.map((s) => s.slotType);
    assert.ok(kinds.includes("hero"));
    assert.ok(kinds.includes("gallery"));
    assert.ok(kinds.includes("content-list"));
    // mosaic: first tile is the 4:3 feature, others 1:1
    const gallery = slots.filter((s) => s.slotType === "gallery");
    assert.equal(gallery.length, 2); // the sf-media item is skipped
    assert.equal(gallery[0].aspect.label, ASPECTS.galleryFeature.label);
    assert.equal(gallery[1].aspect.label, ASPECTS.gallerySquare.label);
  });

  it("uses imageQuery as the selection hint when present", () => {
    const slots = scanImageSlots(specFixture());
    const hero = slots.find((s) => s.slotType === "hero")!;
    assert.equal(hero.imageQuery, "espresso machine closeup");
    assert.ok(hero.prompt.includes("espresso"));
    assert.ok(hero.prompt.includes("wide hero illustration"));
  });

  it("derives alt text from the item's own content", () => {
    const slots = scanImageSlots(specFixture());
    const gal = slots.filter((s) => s.slotType === "gallery");
    assert.equal(gal[0].alt, "Ember carrots");
    const cl = slots.filter((s) => s.slotType === "content-list");
    assert.equal(cl[0].alt, "Sourdough pizza");
  });

  it("skips content types without an image field", () => {
    const raw = rawSpecFixture() as unknown as Record<string, unknown>;
    (raw.pages as Record<string, unknown>[])[0].sections = [
      { id: "cl-1", type: "content-list", props: { title: "X", contentType: "dishes" } },
    ];
    const spec = sanitizeSpec({
      ...raw,
      contentTypes: [{ name: "dishes", label: "Dishes", fields: [{ name: "title", label: "Title", type: "text" }], items: [{ title: "A" }] }],
    })!;
    const slots = scanImageSlots(spec);
    assert.equal(slots.filter((s) => s.slotType === "content-list").length, 0);
  });

  it("is deterministic: same spec → identical hashes", () => {
    const a = scanImageSlots(specFixture());
    const b = scanImageSlots(specFixture());
    assert.deepEqual(a.map((s) => s.contentHash), b.map((s) => s.contentHash));
  });

  it("changes the hash when content changes (cache invalidation)", () => {
    const s1 = specFixture();
    const a = scanImageSlots(s1);
    const gal = s1.pages[0].sections.find((s) => s.type === "gallery");
    const items = gal?.props.items as Record<string, unknown>[] | undefined;
    if (items && items[0]) items[0].caption = "Different dish";
    const b = scanImageSlots(s1);
    const ga = a.filter((s) => s.slotType === "gallery");
    const gb = b.filter((s) => s.slotType === "gallery");
    assert.notEqual(ga[0].contentHash, gb[0].contentHash);
  });
});

describe("detectArchetype", () => {
  it("detects a cafe from its content", () => {
    assert.equal(detectArchetype("coffee, espresso, roastery, wide hero illustration"), "food");
  });
  it("detects Persian clinic content", () => {
    assert.equal(detectArchetype("کلینیک دندان‌پزشکی، درمان، ایمپلنت"), "health");
  });
  it("falls back to generic for unknown topics", () => {
    assert.equal(detectArchetype("xyzzy plugh zzx"), "generic");
  });
});

describe("local SVG generator", () => {
  const spec = specFixture();
  const slots = scanImageSlots(spec);
  const hero = slots.find((s) => s.slotType === "hero")!;

  it("produces an SVG with the slot's exact aspect", () => {
    const img = generateLocal(hero, spec);
    assert.equal(img.provider, "local-svg");
    assert.equal(img.mime, "image/svg+xml");
    assert.equal(img.width, ASPECTS.heroWide.w);
    assert.equal(img.height, ASPECTS.heroWide.h);
    assert.ok(img.bytes.length > 100);
  });

  it("is deterministic per slot (byte-identical)", () => {
    const a = renderLocalSvg({
      width: 800, height: 800, keywords: ["coffee"], archetype: "food",
      palette: { primary: "#6366F1", secondary: "#22D3EE", bg: "#0C0C14", surface: "#14141F", text: "#ECECF1" },
      headingWeight: 800, seed: "abc",
    });
    const b = renderLocalSvg({
      width: 800, height: 800, keywords: ["coffee"], archetype: "food",
      palette: { primary: "#6366F1", secondary: "#22D3EE", bg: "#0C0C14", surface: "#14141F", text: "#ECECF1" },
      headingWeight: 800, seed: "abc",
    });
    assert.deepEqual(a.bytes, b.bytes);
  });

  it("renders content-derived output: different keyword → different bytes", () => {
    const a = renderLocalSvg({
      width: 800, height: 800, keywords: ["coffee"], archetype: "food",
      palette: { primary: "#6366F1", secondary: "#22D3EE", bg: "#0C0C14", surface: "#14141F", text: "#ECECF1" },
      headingWeight: 800, seed: "abc",
    });
    const b = renderLocalSvg({
      width: 800, height: 800, keywords: ["dentist"], archetype: "health",
      palette: { primary: "#6366F1", secondary: "#22D3EE", bg: "#0C0C14", surface: "#14141F", text: "#ECECF1" },
      headingWeight: 800, seed: "abc",
    });
    assert.notDeepEqual(a.bytes, b.bytes);
  });

  it("escapes XML-unsafe characters in the keyword wordmark", () => {
    const img = renderLocalSvg({
      width: 800, height: 800, keywords: ["a<b>&c"], archetype: "generic",
      palette: { primary: "#6366F1", secondary: "#22D3EE", bg: "#0C0C14", surface: "#14141F", text: "#ECECF1" },
      headingWeight: 800, seed: "x",
    });
    const text = img.bytes.toString("utf8");
    assert.ok(text.includes("a&lt;b&gt;&amp;c"));
    assert.ok(!text.includes("a<b>&c"));
  });

  it("validates aspect/quality rules", () => {
    assert.equal(validateImage({ mime: "image/png", width: 1280, height: 720 }), null);
    assert.equal(validateImage({ mime: "image/svg+xml", width: 800, height: 800 }), null);
    assert.equal(validateImage({ mime: "image/png", width: 200, height: 100 }), "MEDIA_TOO_SMALL");
    assert.equal(validateImage({ mime: "application/octet-stream", width: 1280, height: 720 }), "MEDIA_MIME_NOT_ALLOWED");
    assert.ok(MIN_IMAGE_WIDTH === 480);
  });
});

describe("openai size mapping", () => {
  it("maps hero-wide to a wide bucket", () => {
    assert.equal(openAiSize(1280, 720), "1792x1024");
  });
  it("maps squares to 1024x1024", () => {
    assert.equal(openAiSize(800, 800), "1024x1024");
  });
  it("maps 4:3 thumbs to the landscape bucket", () => {
    assert.equal(openAiSize(640, 480), "1536x1024");
    assert.equal(openAiSize(1200, 900), "1536x1024");
  });
});

// ---------- roadmap V2: multi-source routing + slot refs ----------

import { resolveSlotRefsInHtml, hasUnresolvedSlotRefs, slotRefOf } from "../../src/modules/media/slot-refs";

describe("slot strategy routing (roadmap V2)", () => {
  it("routes schematic content to the SVG generator", () => {
    const raw = rawSpecFixture() as unknown as Record<string, unknown>;
    (raw.pages as Record<string, unknown>[])[0].sections = [
      { id: "hero-1", type: "hero", variant: "split", props: { title: "How it works", imageQuery: "architecture diagram of the platform" } },
    ];
    const spec = sanitizeSpec(raw)!;
    const slots = scanImageSlots(spec);
    assert.equal(slots.length, 1);
    assert.equal(slots[0].strategy, "svg");
  });

  it("routes Persian diagram content to SVG too", () => {
    const raw = rawSpecFixture() as unknown as Record<string, unknown>;
    (raw.pages as Record<string, unknown>[])[0].sections = [
      { id: "hero-1", type: "hero", variant: "split", props: { title: "فرآیند کار", imageQuery: "نمودار مراحل سفارش" } },
    ];
    const spec = sanitizeSpec(raw)!;
    assert.equal(scanImageSlots(spec)[0].strategy, "svg");
  });

  it("routes pictorial content to the AI generator", () => {
    const raw = rawSpecFixture() as unknown as Record<string, unknown>;
    (raw.pages as Record<string, unknown>[])[0].sections = [
      { id: "hero-1", type: "hero", variant: "split", props: { title: "Great coffee", imageQuery: "espresso machine closeup" } },
    ];
    const spec = sanitizeSpec(raw)!;
    assert.equal(scanImageSlots(spec)[0].strategy, "ai-gen");
  });

  it("attaches content keywords for the archive tags", () => {
    const slots = scanImageSlots(specFixture());
    const hero = slots.find((s) => s.slotType === "hero")!;
    assert.ok(hero.keywords.length > 0);
    assert.ok(hero.keywords.includes("espresso") || hero.keywords.includes("machine"));
  });
});

describe("resolveSlotRefsInHtml (roadmap V2)", () => {
  const ref = slotRefOf("hero:home:hero-1");
  const html = (src: string) => `<main><img class="hero-img" src="${src}" alt="x"></main>`;

  it("substitutes resolvable refs with the real URL", () => {
    const out = resolveSlotRefsInHtml(html(ref), (key) =>
      key === "hero:home:hero-1" ? "/api/media/cm123" : null
    );
    assert.ok(out.includes('src="/api/media/cm123"'));
    assert.equal(hasUnresolvedSlotRefs(out), false);
    assert.ok(out.includes("<img"));
  });

  it("strips the whole <img> when the slot is unresolved (gradient shows)", () => {
    const out = resolveSlotRefsInHtml(html(ref), () => null);
    assert.ok(!out.includes("<img"));
    assert.equal(hasUnresolvedSlotRefs(out), false);
  });

  it("handles mixed resolved and unresolved refs in one document", () => {
    const doc = `<div>${html(ref)}</div><div>${html(slotRefOf("gallery:gal-1:0"))}</div>`;
    const out = resolveSlotRefsInHtml(doc, (key) =>
      key === "hero:home:hero-1" ? "/api/media/cm123" : null
    );
    assert.ok(out.includes("/api/media/cm123"));
    assert.ok(!out.includes("sf-media:slot:"));
    assert.equal(out.split("<img").length - 1, 1);
  });

  it("leaves documents without slot refs untouched", () => {
    const plain = '<img src="/api/media/cm123" alt="x">';
    assert.equal(resolveSlotRefsInHtml(plain, () => "/nope"), plain);
  });

  it("never rewrites a slot ref outside a src attribute", () => {
    const doc = `<p>Use ${ref} in your dashboard</p>${html(ref)}`;
    const out = resolveSlotRefsInHtml(doc, () => "/api/media/cm123");
    assert.ok(out.includes(`Use ${ref} in your dashboard`));
    assert.ok(out.includes('src="/api/media/cm123"'));
  });
});

describe("isBrokenImageSrc (VERIFY image probe)", () => {
  const { isBrokenImageSrc } = require("../../src/modules/verify/gate") as {
    isBrokenImageSrc: (src: string | null | undefined) => boolean;
  };
  it("flags empty, placeholder and leftover slot-ref srcs", () => {
    assert.equal(isBrokenImageSrc(""), true);
    assert.equal(isBrokenImageSrc(null), true);
    assert.equal(isBrokenImageSrc(undefined), true);
    assert.equal(isBrokenImageSrc("#"), true);
    assert.equal(isBrokenImageSrc("undefined"), true);
    assert.equal(isBrokenImageSrc("null"), true);
    assert.equal(isBrokenImageSrc("sf-media:slot:hero:home:h1"), true);
    assert.equal(isBrokenImageSrc("sf-media:abc123XYZ456"), true);
  });
  it("accepts real platform URLs and data URIs", () => {
    assert.equal(isBrokenImageSrc("/api/media/cm1234567890abcd"), false);
    assert.equal(isBrokenImageSrc("data:image/svg+xml,%3Csvg%3E"), false);
  });
});
