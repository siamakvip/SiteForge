// Domain access control — IDOR prevention (spec §4): a customer must never
// reach another customer's domain asset or order. ADMIN bypasses.

import { test } from "node:test";
import assert from "node:assert/strict";
import { assertDomainAccess, assertOrderAccess } from "../../src/modules/domains/access";

const owner = { id: "u1", role: "USER" };
const stranger = { id: "u2", role: "USER" };
const admin = { id: "u3", role: "ADMIN" };

test("domain asset: owner ok, admin ok, stranger forbidden", () => {
  assert.doesNotThrow(() => assertDomainAccess({ ownerId: "u1" }, owner));
  assert.doesNotThrow(() => assertDomainAccess({ ownerId: "u1" }, admin));
  assert.throws(() => assertDomainAccess({ ownerId: "u1" }, stranger), /DOMAINS_FORBIDDEN/);
});

test("order: owner ok, admin ok, stranger forbidden", () => {
  assert.doesNotThrow(() => assertOrderAccess({ ownerId: "u1" }, owner));
  assert.doesNotThrow(() => assertOrderAccess({ ownerId: "u1" }, admin));
  assert.throws(() => assertOrderAccess({ ownerId: "u1" }, stranger), /DOMAINS_FORBIDDEN/);
});

test("suspended role strings do not accidentally grant admin", () => {
  assert.throws(() => assertDomainAccess({ ownerId: "u1" }, { id: "u2", role: "admin " }), /DOMAINS_FORBIDDEN/, "role check is exact");
  assert.throws(() => assertDomainAccess({ ownerId: "u1" }, { id: "u2", role: "USER" }), /DOMAINS_FORBIDDEN/);
});
