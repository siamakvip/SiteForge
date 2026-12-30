// Domain validation — pure, no DB (spec §4: name/IDN/punycode validation).

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  normalizeDomainInput,
  validateNameservers,
  validateContact,
  redactContactDeep,
  clampYears,
} from "../../src/modules/domains/validation";

test("normalize: ascii domains pass through, uppercase/scheme stripped", () => {
  const r = normalizeDomainInput("HTTPS://WWW.Example.COM/path");
  assert.ok(r.ok);
  assert.equal(r.name, "example.com");
  assert.equal(r.tld, "com");
});

test("normalize: IDN → punycode, unicode kept", () => {
  const r = normalizeDomainInput("مثال.آزمایشی");
  assert.ok(r.ok, "IDN input should normalize");
  assert.match(r.name, /^xn--/);
  assert.notEqual(r.unicodeName, r.name);
});

test("normalize: rejects garbage", () => {
  assert.equal(normalizeDomainInput("not-a-domain").ok, false);
  assert.equal(normalizeDomainInput("").ok, false);
  assert.equal(normalizeDomainInput(null).ok, false);
  assert.equal(normalizeDomainInput("example").ok, false, "bare label without TLD");
  assert.equal(normalizeDomainInput("exa_mple.com").ok, false, "underscore label");
});

test("nameservers: hostnames only, no IPs, no schemes", () => {
  assert.equal(validateNameservers(["ns1.example.com", "NS2.Example.COM."]).ok, true);
  assert.equal(validateNameservers(["1.2.3.4"]).ok, false);
  assert.equal(validateNameservers(["https://ns1.example.com"]).ok, false);
  assert.equal(validateNameservers([]).ok, false);
  assert.equal(validateNameservers(["single"]).ok, false);
});

test("contact: required fields, email/country/phone shape, clamped output", () => {
  const ok = validateContact({
    firstName: "A", lastName: "B", email: "a@b.co", phone: "+49 30 123456",
    address1: "Street 1", city: "Berlin", zip: "10115", country: "de",
  });
  assert.ok(ok.ok);
  assert.equal(ok.contact.country, "DE", "country normalized to alpha-2 upper");

  assert.equal(validateContact({}).ok, false);
  assert.equal(
    validateContact({ firstName: "A", lastName: "B", email: "nope", phone: "+49 30", address1: "x", city: "y", zip: "z", country: "DE" }).ok,
    false,
    "bad email"
  );
  assert.equal(
    validateContact({ firstName: "A", lastName: "B", email: "a@b.co", phone: "+49 30", address1: "x", city: "y", zip: "z", country: "GERMANY" }).ok,
    false,
    "non alpha-2 country"
  );
});

test("redactContactDeep strips contact PII from provider payloads", () => {
  const out = redactContactDeep({
    orderId: "x",
    contactInformation: { firstName: "Jane", email: "j@x.co" },
    nested: { email: "hidden@x.co", keep: 1 },
  });
  assert.equal(out.orderId, "x");
  assert.equal(JSON.stringify(out).includes("Jane"), false);
  assert.equal(JSON.stringify(out).includes("j@x.co"), false);
  assert.equal(JSON.stringify(out).includes("hidden@x.co"), false);
  assert.equal((out as { nested: { keep: number } }).nested.keep, 1);
});

test("clampYears bounds by TLD policy", () => {
  assert.equal(clampYears(2, 1, 10), 2);
  assert.equal(clampYears(0, 1, 10), null);
  assert.equal(clampYears(11, 1, 10), null);
  assert.equal(clampYears("3", 1, 10), null, "non-number");
});

test("contact phone: E.164 required and normalized (audit B7 — provider rejects non-E.164 AFTER payment)", () => {
  const ok = validateContact({
    firstName: "A", lastName: "B", email: "a@b.co", phone: "+49 (30) 123-456",
    address1: "x", city: "y", zip: "z", country: "DE",
  });
  assert.ok(ok.ok, "formatted E.164 accepted");
  assert.equal(ok.ok && ok.contact.phone, "+4930123456", "stored normalized (no punctuation)");

  const bad = (phone: string) =>
    validateContact({ firstName: "A", lastName: "B", email: "a@b.co", phone, address1: "x", city: "y", zip: "z", country: "DE" }).ok;
  assert.equal(bad("0912 345 6789"), false, "no country code (+) → reject");
  assert.equal(bad("+4930"), false, "too short");
  assert.equal(bad("+0 1234567"), false, "CC cannot start with 0");
  assert.equal(bad("+49abc123456"), false, "letters → reject");
  assert.equal(bad("+49 123456789012345678"), false, "too long (>15 digits)");
});
