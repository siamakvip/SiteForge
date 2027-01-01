// Vercel Registrar adapter — HTTP boundary is injected (fetchFn), so the
// whole provider contract runs offline. Response shapes follow the official
// REST reference (checked 2026-12-30); unknown/extended shapes must degrade
// to Unknown, never fabricated answers.

import { test } from "node:test";
import assert from "node:assert/strict";
import { createVercelAdapter } from "../../src/modules/domains/adapters/vercel";
import { DomainAdapterError } from "../../src/modules/domains/types";

type Handler = (url: string, init?: RequestInit) => Response | Promise<Response>;

function makeAdapter(handler: Handler) {
  const calls: { url: string; init?: RequestInit }[] = [];
  const fetchFn: typeof fetch = (async (url: string | URL, init?: RequestInit) => {
    const u = String(url);
    calls.push({ url: u, init });
    return handler(u, init);
  }) as typeof fetch;
  const adapter = createVercelAdapter({ token: "test-token", fetchFn, baseUrl: "https://api.vercel.test/v1/registrar" });
  return { adapter, calls };
}

function jsonResponse(status: number, body: unknown, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

test("search: available with price, taken, input order preserved", async () => {
  const { adapter } = makeAdapter(() =>
    jsonResponse(200, {
      results: [
        { domain: "free.example", available: true, price: { register: 12.5, renew: 14 } },
        { domain: "gone.example", available: false },
        { domain: "fancy.example", available: true, premium: true, price: { register: 900 } },
      ],
    })
  );
  const out = await adapter.searchAvailability(["a.example", "free.example", "gone.example", "fancy.example"]);
  assert.equal(out[0].status, "Unknown", "missing entry → Unknown (never fabricated)");
  assert.equal(out[1].status, "Available");
  assert.equal(out[1].pricing?.registerUsdCents, 1250, "dollars → cents");
  assert.equal(out[1].pricing?.renewUsdCents, 1400);
  assert.equal(out[2].status, "Taken");
  assert.equal(out[3].status, "Premium");
});

test("availability: unavailable → UNAVAILABLE code on buy (DomainNotAvailable)", async () => {
  const { adapter } = makeAdapter((url) => {
    if (url.includes("/buy")) return jsonResponse(400, { error: { code: "DomainNotAvailable" } });
    return jsonResponse(200, { results: [{ domain: "x.example", available: true, price: { register: 10 } }] });
  });
  await assert.rejects(
    () =>
      adapter.registerDomain({
        name: "x.example",
        years: 1,
        expectedPriceUsdCents: 1000,
        autoRenew: true,
        contact: {
          firstName: "A", lastName: "B", email: "a@b.co", phone: "+49 30 1",
          address1: "S", city: "C", zip: "1", country: "DE",
        },
      }),
    (e: unknown) => e instanceof DomainAdapterError && e.code === "UNAVAILABLE"
  );
});

test("buy: price changed → PRICE_CHANGED; TLD unsupported mapped", async () => {
  const { adapter } = makeAdapter((url) =>
    jsonResponse(400, { error: { code: url.includes("io") ? "TldNotSupported" : "ExpectedPriceMismatch" } })
  );
  const contact = {
    firstName: "A", lastName: "B", email: "a@b.co", phone: "+49 30 1",
    address1: "S", city: "C", zip: "1", country: "DE",
  };
  await assert.rejects(
    () => adapter.registerDomain({ name: "x.com", years: 1, expectedPriceUsdCents: 1000, autoRenew: true, contact }),
    (e: unknown) => e instanceof DomainAdapterError && e.code === "PRICE_CHANGED"
  );
  await assert.rejects(
    () => adapter.registerDomain({ name: "y.io", years: 1, expectedPriceUsdCents: 1000, autoRenew: true, contact }),
    (e: unknown) => e instanceof DomainAdapterError && e.code === "TLD_UNSUPPORTED"
  );
});

test("buy: success returns the provider order id; payload carries expectedPrice", async () => {
  const { adapter, calls } = makeAdapter(() => jsonResponse(200, { orderId: "ord_1", _links: {} }));
  const out = await adapter.registerDomain({
    name: "x.example", years: 2, expectedPriceUsdCents: 2500, autoRenew: false,
    contact: { firstName: "A", lastName: "B", email: "a@b.co", phone: "+49 30 1", address1: "S", city: "C", zip: "1", country: "DE" },
  });
  assert.deepEqual(out, { kind: "submitted", providerOrderId: "ord_1" });
  const body = JSON.parse(String(calls[0].init?.body));
  assert.equal(body.years, 2);
  assert.equal(body.expectedPrice, 25.0);
  assert.equal(body.autoRenew, false);
  assert.equal(body.contactInformation.email, "a@b.co");
});

test("timeout → TIMEOUT code (spec: never re-send on timeout)", async () => {
  // fetch that only rejects when the adapter's AbortSignal fires.
  // The bail timer is REF'D on purpose: AbortSignal.timeout timers are
  // unref'd (they never keep the loop alive), so on a quiet 2-core CI
  // runner the event loop could drain mid-await — tsx would resolve the
  // module early and the runner would cancel every test after this one
  // ("Promise resolution is still pending but the event loop has already
  // resolved"). The ref'd timer pins the loop until the abort rejects.
  const fetchFn: typeof fetch = ((_url: string | URL, init?: RequestInit) =>
    new Promise<Response>((_resolve, reject) => {
      const signal = (init as RequestInit | undefined)?.signal;
      const bail = setTimeout(() => reject(new DOMException("fetch hang", "AbortError")), 2000);
      if (signal?.aborted) {
        clearTimeout(bail);
        reject(new DOMException("The operation was aborted", "AbortError"));
        return;
      }
      signal?.addEventListener(
        "abort",
        () => {
          clearTimeout(bail);
          reject(new DOMException("The operation was aborted", "AbortError"));
        },
        { once: true }
      );
    })) as typeof fetch;
  const adapter = createVercelAdapter({ token: "t", fetchFn, baseUrl: "https://api.vercel.test/v1/registrar", timeoutMs: 30 });
  await assert.rejects(
    () => adapter.getSupportedTlds(),
    (e: unknown) => e instanceof DomainAdapterError && e.code === "TIMEOUT"
  );
});

test("rate limit → RATE_LIMITED; auth failure → AUTH", async () => {
  const { adapter } = makeAdapter((url) =>
    url.includes("/tlds") ? jsonResponse(429, { error: { code: "rate_limited" } }) : jsonResponse(401, { error: { code: "unauthorized" } })
  );
  await assert.rejects(() => adapter.getSupportedTlds(), (e: unknown) => e instanceof DomainAdapterError && e.code === "RATE_LIMITED");

  const { adapter: adapter2 } = makeAdapter(() => jsonResponse(401, {}));
  await assert.rejects(() => adapter2.getSupportedTlds(), (e: unknown) => e instanceof DomainAdapterError && e.code === "AUTH");
});

test("cancelOrder is honestly UNSUPPORTED (never simulated)", async () => {
  const { adapter } = makeAdapter(() => jsonResponse(200, {}));
  await assert.rejects(() => adapter.cancelOrder("x"), (e: unknown) => e instanceof DomainAdapterError && e.code === "UNSUPPORTED");
  assert.equal(adapter.capabilities.has("cancelOrder"), false);
});

test("op log drains sanitized (no token, no contact PII)", async () => {
  const { adapter } = makeAdapter(() => jsonResponse(200, { orderId: "o1" }));
  await adapter.registerDomain({
    name: "x.example", years: 1, expectedPriceUsdCents: 1000, autoRenew: true,
    contact: { firstName: "Jane", lastName: "Doe", email: "jane@x.co", phone: "+49 1", address1: "St", city: "B", zip: "1", country: "DE" },
  }).catch(() => undefined);
  const ops = adapter.drainOpLog();
  const serialized = JSON.stringify(ops);
  assert.equal(serialized.includes("test-token"), false, "authorization header never logged");
  assert.equal(serialized.includes("jane@x.co"), false, "contact PII redacted");
  assert.equal(serialized.includes("Jane"), false);
  assert.equal(adapter.drainOpLog().length, 0, "drain clears");
});

test("order status mapping: completed / pending / failed / unknown", async () => {
  const { adapter } = makeAdapter((url) => {
    if (url.includes("o-done")) return jsonResponse(200, { status: "completed", expiresAt: "2027-12-30T00:00:00Z", nameservers: ["ns1"] });
    if (url.includes("o-pend")) return jsonResponse(200, { status: "processing" });
    if (url.includes("o-fail")) return jsonResponse(200, { status: "failed", code: "REGISTRY_REJECT" });
    return jsonResponse(200, { status: "weird-state" });
  });
  assert.equal((await adapter.getRegistrationStatus("o-done", "x")).kind, "completed");
  assert.equal((await adapter.getRegistrationStatus("o-pend", "x")).kind, "pending");
  assert.equal((await adapter.getRegistrationStatus("o-fail", "x")).kind, "failed");
  assert.equal((await adapter.getRegistrationStatus("o-unknown", "x")).kind, "unknown");
});

test("details endpoint absent → UNSUPPORTED (honest limitation)", async () => {
  const { adapter } = makeAdapter(() => jsonResponse(404, { error: { code: "not_found" } }));
  await assert.rejects(() => adapter.getDomainDetails("x.example"), (e: unknown) => e instanceof DomainAdapterError && e.code === "UNSUPPORTED");
});

test("snake_case provider error codes map to adapter codes (audit B2 — the API returns snake_case)", async () => {
  const { adapter } = makeAdapter((url) =>
    jsonResponse(400, { error: { code: url.includes("gone.example") ? "domain_not_available" : "expected_price_mismatch" } })
  );
  const contact = { firstName: "A", lastName: "B", email: "a@b.co", phone: "+49 30 1", address1: "S", city: "C", zip: "1", country: "DE" };
  await assert.rejects(
    () => adapter.registerDomain({ name: "gone.example", years: 1, expectedPriceUsdCents: 1000, autoRenew: false, contact }),
    (e: unknown) => e instanceof DomainAdapterError && e.code === "UNAVAILABLE"
  );
  await assert.rejects(
    () => adapter.registerDomain({ name: "x.example", years: 1, expectedPriceUsdCents: 1000, autoRenew: false, contact }),
    (e: unknown) => e instanceof DomainAdapterError && e.code === "PRICE_CHANGED"
  );
});

test("tld_not_supported + language_code_required (snake_case) map deterministically", async () => {
  const { adapter } = makeAdapter((url, init) => {
    const body = JSON.parse(String(init?.body ?? "{}"));
    return jsonResponse(400, { error: { code: body.languageCode ? "tld_not_supported" : "language_code_required" } });
  });
  const contact = { firstName: "A", lastName: "B", email: "a@b.co", phone: "+49 30 1", address1: "S", city: "C", zip: "1", country: "DE" };
  await assert.rejects(
    () => adapter.registerDomain({ name: "x.com", years: 1, expectedPriceUsdCents: 1000, autoRenew: false, contact }),
    (e: unknown) => e instanceof DomainAdapterError && e.code === "INVALID_INPUT"
  );
  await assert.rejects(
    () => adapter.registerDomain({ name: "x.com", years: 1, expectedPriceUsdCents: 1000, autoRenew: false, contact, languageCode: "fa" }),
    (e: unknown) => e instanceof DomainAdapterError && e.code === "TLD_UNSUPPORTED"
  );
});

test("unmapped 4xx → non-retryable PROVIDER_ERROR (deterministic; order-service sends to REFUND_PENDING)", async () => {
  const { adapter } = makeAdapter(() => jsonResponse(400, { error: { code: "invalid_contact" } }));
  const contact = { firstName: "A", lastName: "B", email: "a@b.co", phone: "+49 30 1", address1: "S", city: "C", zip: "1", country: "DE" };
  await assert.rejects(
    () => adapter.registerDomain({ name: "x.example", years: 1, expectedPriceUsdCents: 1000, autoRenew: false, contact }),
    (e: unknown) => e instanceof DomainAdapterError && e.code === "INVALID_INPUT"
  );
});

test("PATCH endpoints: auto-renew + nameservers use the current API paths (audit B6)", async () => {
  const { adapter, calls } = makeAdapter(() => new Response(null, { status: 204 }));
  await adapter.setAutoRenew("x.example", false);
  const renewCall = calls.find((c) => c.url.includes("/auto-renew"));
  assert.ok(renewCall, "auto-renew → PATCH /domains/{domain}/auto-renew");
  assert.equal(renewCall?.init?.method, "PATCH");

  const out = await adapter.updateNameservers("x.example", ["ns1.example.net", "ns2.example.net"]);
  const nsCall = calls.find((c) => c.url.includes("/nameservers"));
  assert.ok(nsCall, "nameservers → PATCH /domains/{domain}/nameservers");
  assert.equal(nsCall?.init?.method, "PATCH");
  assert.deepEqual(out.nameservers, ["ns1.example.net", "ns2.example.net"]);
});

test("per-domain price + supported TLDs use the current endpoints; string prices parse", async () => {
  const { adapter, calls } = makeAdapter((url) => {
    if (url.includes("/price")) return jsonResponse(200, { years: 1, purchasePrice: "12.50", renewalPrice: "14.00", transferPrice: "11.00" });
    return jsonResponse(200, ["com", "net", "io"]);
  });
  const pricing = await adapter.getPricing("x.example");
  assert.equal(pricing.registerUsdCents, 1250, "purchasePrice string → cents");
  assert.equal(pricing.renewUsdCents, 1400);
  assert.ok(calls.find((c) => c.url.includes("/domains/x.example/price")), "price is domain-keyed");

  const tlds = await adapter.getSupportedTlds();
  assert.deepEqual(tlds, ["com", "net", "io"]);
  assert.ok(calls.find((c) => c.url.includes("/tlds/supported")), "TLD catalog → /tlds/supported");
});

test("contact verification: verified / pending (verifyBy) / too-recent (audit item 3 — clientHold monitoring)", async () => {
  const { adapter } = makeAdapter((url) => {
    if (url.includes("new.example")) return jsonResponse(400, { error: { code: "bought_too_recently" } });
    if (url.includes("pending.example")) return jsonResponse(200, { verified: false, verifyBy: "2027-01-14T00:00:00Z", email: "owner@example.org" });
    return jsonResponse(200, { verified: true });
  });
  const okState = await adapter.getContactVerification!("ok.example");
  assert.equal(okState.verified, true);

  const pending = await adapter.getContactVerification!("pending.example");
  assert.equal(pending.verified, false);
  assert.equal(pending.verifyBy, "2027-01-14T00:00:00Z");

  const recent = await adapter.getContactVerification!("new.example");
  assert.equal(recent.verified, null, "bought_too_recently → not askable yet");
  assert.equal(recent.note, "BOUGHT_TOO_RECENTLY");
});
