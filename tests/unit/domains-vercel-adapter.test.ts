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
  const fetchFn: typeof fetch = ((_url: string | URL, init?: RequestInit) =>
    new Promise<Response>((_resolve, reject) => {
      const signal = (init as RequestInit | undefined)?.signal;
      if (signal?.aborted) reject(new DOMException("The operation was aborted", "AbortError"));
      else signal?.addEventListener("abort", () => reject(new DOMException("The operation was aborted", "AbortError")));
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
