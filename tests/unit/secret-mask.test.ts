// Security hardening: admin settings secrets must be masked in API responses
// and resolved correctly on save. See src/lib/secret-mask.ts.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  SECRET_MASK_PREFIX,
  isMaskedSecret,
  maskSecret,
  redactSettingsForClient,
  resolveSecretUpdate,
} from "../../src/lib/secret-mask";

test("maskSecret: null/empty → null", () => {
  assert.equal(maskSecret(null), null);
  assert.equal(maskSecret(undefined), null);
  assert.equal(maskSecret(""), null);
});

test("maskSecret: reveals only the last 4 chars behind the sentinel", () => {
  const masked = maskSecret("sk-proj-abcdefgh1234");
  assert.ok(masked?.startsWith(SECRET_MASK_PREFIX));
  assert.ok(masked?.endsWith("1234"));
  assert.ok(!masked!.includes("sk-proj"));
  // Short secrets reveal nothing usable.
  assert.equal(maskSecret("abc"), `${SECRET_MASK_PREFIX}\u2022\u2022\u2022\u2022`);
});

test("isMaskedSecret: only sentinel-prefixed values count", () => {
  assert.ok(isMaskedSecret(`${SECRET_MASK_PREFIX}1234`));
  assert.equal(isMaskedSecret("sk-real-key"), false);
  assert.equal(isMaskedSecret(null), false);
  assert.equal(isMaskedSecret(""), false);
});

test("resolveSecretUpdate: masked echo keeps the stored secret", () => {
  const out = resolveSecretUpdate(`${SECRET_MASK_PREFIX}abcd`, "stored-real-key", null);
  assert.equal(out, "stored-real-key");
});

test("resolveSecretUpdate: plain non-empty value replaces (and trims)", () => {
  assert.equal(resolveSecretUpdate("  new-key  ", "old", null), "new-key");
});

test("resolveSecretUpdate: empty value uses clearTo", () => {
  // aiApiKey: empty clears.
  assert.equal(resolveSecretUpdate("", "old", null), null);
  assert.equal(resolveSecretUpdate(null, "old", null), null);
  // smtpPass: empty keeps the stored password (blank=keep rule).
  assert.equal(resolveSecretUpdate("", "old-pass", "old-pass"), "old-pass");
});

test("redactSettingsForClient: masks both secrets, preserves the rest", () => {
  const row = {
    id: "system",
    aiBaseUrl: "https://api.example.com",
    aiApiKey: "sk-super-secret-9999",
    aiModel: "glm-4.6",
    smtpPass: "mail-pass-7777",
  };
  const out = redactSettingsForClient(row);
  assert.equal(out.aiApiKey, `${SECRET_MASK_PREFIX}9999`);
  assert.equal(out.smtpPass, `${SECRET_MASK_PREFIX}7777`);
  assert.equal(out.aiBaseUrl, "https://api.example.com");
  assert.equal(out.aiModel, "glm-4.6");
  assert.equal((out as { id?: string }).id, "system");
  // The original row object must be untouched.
  assert.equal(row.aiApiKey, "sk-super-secret-9999");
});
