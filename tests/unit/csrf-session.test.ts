// Phase 3 security tests (roadmap item: CSRF/session test suite):
// - middleware Origin-based CSRF defense for unsafe API methods
// - session cookie gate for /dashboard and /admin (role check, bad tokens)
// - in-process rate limiter behavior (fixed window)
//
// The middleware runs under tsx via a plain node:test — jose + next/server
// both load in the node runtime; AUTH_SECRET is pinned for determinism.

process.env.AUTH_SECRET = "csrf-session-test-secret-0123456789";

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { SignJWT } from "jose";
import { middleware } from "../../src/middleware";
import { allow } from "../../src/lib/rate-limit";

const secret = new TextEncoder().encode(process.env.AUTH_SECRET);

function req(pathname: string, init: { method?: string; origin?: string | null; host?: string; cookie?: string } = {}) {
  const url = `http://app.local${pathname}`;
  const headers = new Headers();
  if (init.origin !== undefined && init.origin !== null) headers.set("origin", init.origin);
  if (init.host) headers.set("host", init.host);
  if (init.cookie) headers.set("cookie", init.cookie);
  return new NextRequest(url, { method: init.method ?? "GET", headers });
}

async function sessionToken(role: "USER" | "ADMIN"): Promise<string> {
  return new SignJWT({ sub: "user-1", role, email: "t@t.dev" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(secret);
}

function assertNext(res: Response | undefined): void {
  // NextResponse.next() → 200 with x-middleware-next header.
  assert.ok(res, "middleware returned no response");
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("x-middleware-next"), "1");
}

describe("CSRF: cross-origin defense on /api", () => {
  it("rejects unsafe methods with a foreign Origin", async () => {
    const res = await middleware(req("/api/sites/x/build", { method: "POST", origin: "https://evil.example", host: "app.local" }));
    assert.equal(res?.status, 403);
  });

  it("rejects unsafe methods with a malformed Origin", async () => {
    const res = await middleware(req("/api/sites/x/build", { method: "POST", origin: ":://bad", host: "app.local" }));
    assert.equal(res?.status, 403);
  });

  it("rejects when Origin host and Host header disagree", async () => {
    const res = await middleware(req("/api/sites/x/build", { method: "DELETE", origin: "https://app.local:8443", host: "app.local" }));
    assert.equal(res?.status, 403);
  });

  it("passes same-origin unsafe methods", async () => {
    assertNext(await middleware(req("/api/sites/x/build", { method: "POST", origin: "http://app.local", host: "app.local" })));
  });

  it("passes non-browser clients (no Origin header)", async () => {
    assertNext(await middleware(req("/api/sites/x/build", { method: "POST", origin: null, host: "app.local" })));
  });

  it("never blocks safe methods", async () => {
    assertNext(await middleware(req("/api/sites/x", { method: "GET", origin: "https://evil.example", host: "app.local" })));
  });
});

describe("session gate for /dashboard and /admin", () => {
  it("redirects anonymous users to /login with a next param", async () => {
    const res = await middleware(req("/dashboard", {}));
    assert.equal(res?.status, 307);
    assert.equal(res?.headers.get("location"), "http://app.local/login?next=%2Fdashboard");
  });

  it("redirects invalid tokens to /login", async () => {
    const res = await middleware(req("/dashboard", { cookie: "sf_session=not-a-jwt" }));
    assert.equal(res?.status, 307);
    assert.equal(res?.headers.get("location"), "http://app.local/login?next=%2Fdashboard");
  });

  it("lets USER sessions through to /dashboard", async () => {
    const token = await sessionToken("USER");
    assertNext(await middleware(req("/dashboard", { cookie: `sf_session=${token}` })));
  });

  it("keeps non-admin users out of /admin", async () => {
    const token = await sessionToken("USER");
    const res = await middleware(req("/admin/health", { cookie: `sf_session=${token}` }));
    assert.equal(res?.status, 307);
    assert.equal(res?.headers.get("location"), "http://app.local/dashboard");
  });

  it("lets ADMIN sessions through to /admin", async () => {
    const token = await sessionToken("ADMIN");
    assertNext(await middleware(req("/admin/health", { cookie: `sf_session=${token}` })));
  });
});

describe("rate limiter (fixed window)", () => {
  it("allows up to the limit then blocks within the window", () => {
    const key = `test-${Math.random()}`;
    assert.equal(allow(key, 2, 60_000), true);
    assert.equal(allow(key, 2, 60_000), true);
    assert.equal(allow(key, 2, 60_000), false);
    assert.equal(allow(key, 2, 60_000), false);
  });

  it("independent keys have independent windows", () => {
    const a = `a-${Math.random()}`;
    const b = `b-${Math.random()}`;
    assert.equal(allow(a, 1, 60_000), true);
    assert.equal(allow(a, 1, 60_000), false);
    assert.equal(allow(b, 1, 60_000), true);
  });
});
