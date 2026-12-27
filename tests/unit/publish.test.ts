// Unit tests for Phase 4 pure logic:
// - SEO surfaces (hostSurface, sitePageUrls, robots rules)
// - publish slug generation (asciiPublicSlugBase)
// - custom-domain utilities (normalizeDomain, TXT helpers)
// - Zarinpal gateway response parsing + Rial amount math
// - middleware hostBridgeRewrite (platform vs subdomain vs custom host)

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { hostSurface, sitePageUrls, platformRobosRules, siteRobotsRules } from "../../src/modules/publish/seo";
import { asciiPublicSlugBase } from "../../src/modules/publish/publish-service";
import { normalizeDomain, txtRecordName, txtRecordValue, txtRecordsContain } from "../../src/modules/publish/domains";
import { rialAmountFor, parseRequestResponse, parseVerifyResponse } from "../../src/modules/billing/payment-gateway";
import { hostBridgeRewrite } from "../../src/middleware";
import { sanitizeSpec } from "../../src/modules/ai-gateway/spec";
import { rawSpecFixture } from "./fixtures";

describe("hostSurface", () => {
  it("is always platform when PLATFORM_ROOT_HOST is unset", () => {
    assert.equal(hostSurface("anything.example.com", ""), "platform");
    assert.equal(hostSurface("burya.ir", undefined), "platform");
  });

  it("recognizes the platform root and www as platform", () => {
    assert.equal(hostSurface("burya.ir", "burya.ir"), "platform");
    assert.equal(hostSurface("www.burya.ir", "burya.ir"), "platform");
    assert.equal(hostSurface("burya.ir:3000", "burya.ir"), "platform");
  });

  it("treats subdomains and foreign hosts as site hosts", () => {
    assert.equal(hostSurface("myshop.burya.ir", "burya.ir"), "site");
    assert.equal(hostSurface("customer-brand.com", "burya.ir"), "site");
  });
});

describe("sitePageUrls", () => {
  const spec = sanitizeSpec(rawSpecFixture())!;

  it("builds path-mode URLs with the home page first", () => {
    const urls = sitePageUrls(spec, "https://burya.ir", "/s/test-cafe");
    assert.equal(urls[0].url, "https://burya.ir/s/test-cafe");
    assert.deepEqual(urls.slice(1).map((u) => u.url), [
      "https://burya.ir/s/test-cafe/contact",
    ]);
    assert.equal(urls[0].priority, 1);
  });

  it("builds host-mode URLs where / IS the home page", () => {
    const urls = sitePageUrls(spec, "https://customer-brand.com", "");
    assert.equal(urls[0].url, "https://customer-brand.com/");
    assert.deepEqual(urls.slice(1).map((u) => u.url), ["https://customer-brand.com/contact"]);
  });
});

describe("robots rules", () => {
  it("platform robots disallow app internals but allow /s/", () => {
    const r = platformRobosRules("https://burya.ir");
    assert.deepEqual(r.rules.disallow, ["/dashboard", "/admin", "/preview", "/api", "/site-bridge", "/suspended"]);
    assert.equal(r.sitemap, "https://burya.ir/sitemap.xml");
  });

  it("site robots allow everything and point at the site's own sitemap", () => {
    const r = siteRobotsRules("https://customer-brand.com");
    assert.deepEqual(r.rules.disallow, []);
    assert.equal(r.sitemap, "https://customer-brand.com/sitemap.xml");
  });
});

describe("asciiPublicSlugBase", () => {
  it("normalizes ASCII slugs", () => {
    assert.equal(asciiPublicSlugBase("My-Cool_Site", "id123"), "my-cool-site");
  });

  it("falls back to a site-id tail for non-ASCII slugs", () => {
    const base = asciiPublicSlugBase("رستوران البرز", "abcde1234567890");
    assert.match(base, /^site-[a-z0-9]+$/);
    const id = "abcde1234567890".replace(/[^a-z0-9]/g, "");
    assert.equal(base, `site-${id.slice(-8)}`);
  });

  it("keeps hyphen-only results DNS-safe", () => {
    const base = asciiPublicSlugBase("---", "e2e4e6e8-e0a2-4b3c-9d10-abcdef123456");
    assert.match(base, /^site-[a-z0-9]+$/);
  });
});

describe("normalizeDomain", () => {
  it("accepts plain domains", () => {
    assert.equal(normalizeDomain("Example.COM"), "example.com");
    assert.equal(normalizeDomain("https://shop.example.co.ir/path"), "shop.example.co.ir");
    assert.equal(normalizeDomain("shop.example.com:8080"), "shop.example.com");
    assert.equal(normalizeDomain("example.com."), "example.com");
  });

  it("rejects non-domains", () => {
    assert.equal(normalizeDomain(""), null);
    assert.equal(normalizeDomain("not a domain"), null);
    assert.equal(normalizeDomain("*.example.com"), null);
    assert.equal(normalizeDomain("_hidden.example.com"), null);
    assert.equal(normalizeDomain("a"), null);
  });
});

describe("TXT verification helpers", () => {
  it("builds the record name/value pair", () => {
    assert.equal(txtRecordName("shop.example.com"), "_siteforge.shop.example.com");
    assert.equal(txtRecordValue("tok123"), "sf-verify tok123");
  });

  it("matches the token inside chunked TXT records", () => {
    const token = "sf" + "a".repeat(60);
    const chunked = [["sf", "a".repeat(60)], ["other"]]; // DNS chunks the long string
    assert.equal(txtRecordsContain(chunked, token), true);
    assert.equal(txtRecordsContain([["nope"]], token), false);
    assert.equal(txtRecordsContain(undefined, token), false);
  });
});

describe("Zarinpal gateway parsing", () => {
  it("parses a successful request response", () => {
    const r = parseRequestResponse({ data: { code: 100, authority: "A0000123" } });
    assert.deepEqual(r, { authority: "A0000123" });
  });

  it("rejects missing authority / error codes", () => {
    assert.equal("error" in parseRequestResponse({ data: { code: 100 } }), true);
    assert.equal("error" in parseRequestResponse({ data: { code: -80 } }), true);
    assert.equal("error" in parseRequestResponse(null), true);
  });

  it("accepts 100 (verified) and 101 (already verified)", () => {
    assert.deepEqual(parseVerifyResponse({ data: { code: 100, ref_id: 98765 } }), { refId: "98765" });
    assert.deepEqual(parseVerifyResponse({ data: { code: 101, ref_id: 98765 } }), { refId: "98765" });
    assert.equal("error" in parseVerifyResponse({ data: { code: -50 } }), true);
  });

  it("converts USD cents to Rials with rounding", () => {
    assert.equal(rialAmountFor(2900, 600_000), 17_400_000); // $29.00
    assert.equal(rialAmountFor(1995, 600_000), 11_970_000); // $19.95
    assert.equal(rialAmountFor(100, 333_333), 333_333); // $1.00
  });
});

function makeReq(url: string, headers: Record<string, string>): NextRequest {
  return new NextRequest(url, { headers });
}

describe("hostBridgeRewrite", () => {
  const ROOT = "platform.test";

  function withRoot(host: string | undefined, fn: () => void) {
    const old = process.env.PLATFORM_ROOT_HOST;
    process.env.PLATFORM_ROOT_HOST = ROOT;
    try {
      fn();
    } finally {
      if (old === undefined) delete process.env.PLATFORM_ROOT_HOST;
      else process.env.PLATFORM_ROOT_HOST = old;
    }
  }

  it("passes platform-host requests through untouched", () => {
    withRoot(ROOT, () => {
      const req = makeReq("https://platform.test/pricing", { host: "platform.test" });
      assert.equal(hostBridgeRewrite(req), null);
    });
  });

  it("disables the bridge entirely when PLATFORM_ROOT_HOST is unset", () => {
    const old = process.env.PLATFORM_ROOT_HOST;
    delete process.env.PLATFORM_ROOT_HOST;
    try {
      const req = makeReq("https://myshop.platform.test/", { host: "myshop.platform.test" });
      assert.equal(hostBridgeRewrite(req), null);
    } finally {
      if (old !== undefined) process.env.PLATFORM_ROOT_HOST = old;
    }
  });

  it("rewrites platform subdomains to /site-bridge/{slug}", () => {
    withRoot(ROOT, () => {
      const req = makeReq("https://myshop.platform.test/contact", {
        host: "myshop.platform.test",
      });
      const res = hostBridgeRewrite(req);
      assert.ok(res);
      // The rewrite target is visible through the destination URL.
      const url = new URL(res.headers.get("x-middleware-rewrite") ?? "");
      assert.equal(url.pathname, "/site-bridge/myshop/contact");
    });
  });

  it("rewrites foreign hosts to the custom-domain bridge", () => {
    withRoot(ROOT, () => {
      const req = makeReq("https://customer-brand.com/", { host: "customer-brand.com" });
      const res = hostBridgeRewrite(req);
      assert.ok(res);
      const url = new URL(res.headers.get("x-middleware-rewrite") ?? "");
      assert.equal(url.pathname, "/site-bridge/_d");
    });
  });

  it("keeps www and bare subdomains on the platform", () => {
    withRoot(ROOT, () => {
      assert.equal(hostBridgeRewrite(makeReq("https://www.platform.test/", { host: "www.platform.test" })), null);
      assert.equal(hostBridgeRewrite(makeReq("https://.platform.test/", { host: ".platform.test" })), null);
    });
  });
});
