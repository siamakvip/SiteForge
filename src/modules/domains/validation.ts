// Domain name / contact / nameserver validation — pure, unit-tested.
//
// IDN handling: user input may be Unicode (e.g. فارسی.example) — the canonical
// asset identity is the punycode ASCII form (via node:url domainToASCII) with
// the original Unicode kept as unicodeName. All provider calls and the DB
// unique key use the punycode form.

import { domainToASCII, domainToUnicode } from "node:url";

export type NormalizeResult =
  | { ok: true; name: string; unicodeName: string; tld: string; sld: string }
  | { ok: false; error: string };

const LABEL_RE = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/;

/** Strip scheme/path/port, lowercase, IDN→punycode, split TLD. */
export function normalizeDomainInput(raw: unknown): NormalizeResult {
  if (typeof raw !== "string") return { ok: false, error: "DOMAIN_INVALID" };
  let v = raw.trim().toLowerCase();
  if (!v) return { ok: false, error: "DOMAIN_EMPTY" };
  v = v.replace(/^[a-z][a-z0-9+.-]*:\/\//, "").replace(/\/.*$/, "");
  v = v.replace(/:\d+$/, "");
  if (v.startsWith("www.")) v = v.slice(4);
  if (v.endsWith(".")) v = v.slice(0, -1);

  // domainToASCII returns "" on invalid Unicode/hostnames.
  const ascii = domainToASCII(v);
  if (!ascii) return { ok: false, error: "DOMAIN_INVALID" };

  const labels = ascii.split(".");
  if (labels.length < 2) return { ok: false, error: "DOMAIN_NEEDS_TLD" };
  for (const l of labels) {
    if (!l || l.length > 63) return { ok: false, error: "DOMAIN_INVALID" };
    if (!LABEL_RE.test(l)) return { ok: false, error: "DOMAIN_INVALID" };
  }
  if (ascii.length > 253) return { ok: false, error: "DOMAIN_TOO_LONG" };
  const tld = labels[labels.length - 1];
  // Classic alpha TLDs + punycode TLDs (IDN registries: xn--<ace>).
  const tldOk = /^[a-z]{2,63}$/.test(tld) || /^xn--[a-z0-9-]{2,59}$/.test(tld);
  if (!tldOk) return { ok: false, error: "DOMAIN_TLD_INVALID" };

  const unicode = domainToUnicode(ascii) || ascii;
  const sld = labels.slice(0, -1).join(".");
  return { ok: true, name: ascii, unicodeName: unicode !== ascii ? unicode : ascii, tld, sld };
}

/** Strict check for names we store/serve (already-normalized form). */
export function isValidPunycodeDomain(name: unknown): name is string {
  if (typeof name !== "string") return false;
  const norm = normalizeDomainInput(name);
  return norm.ok && norm.name === name.toLowerCase();
}

/** NS entries must be plain hostnames (no IPs, no schemes). */
export function validateNameservers(input: unknown): { ok: true; nameservers: string[] } | { ok: false; error: string } {
  if (!Array.isArray(input) || input.length === 0 || input.length > 13) {
    return { ok: false, error: "NAMESERVERS_INVALID" };
  }
  const out: string[] = [];
  for (const raw of input) {
    if (typeof raw !== "string") return { ok: false, error: "NAMESERVERS_INVALID" };
    const v = raw.trim().toLowerCase().replace(/\.$/, "");
    const labels = v.split(".");
    if (labels.length < 2 || labels.some((l) => !l || l.length > 63 || !LABEL_RE.test(l))) {
      return { ok: false, error: "NAMESERVERS_INVALID" };
    }
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(v)) return { ok: false, error: "NAMESERVERS_INVALID" };
    out.push(v);
  }
  return { ok: true, nameservers: out };
}

export type ContactInput = Partial<Record<keyof DomainContactShape, unknown>>;

export type DomainContactShape = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address1: string;
  address2?: string;
  city: string;
  state?: string;
  zip: string;
  country: string;
  companyName?: string;
  fax?: string;
};

const REQUIRED_CONTACT: (keyof DomainContactShape)[] = [
  "firstName", "lastName", "email", "phone", "address1", "city", "zip", "country",
];

function isNonEmptyString(v: unknown): v is string {
  return typeof v === "string" && v.trim().length > 0 && v.trim().length <= 200;
}

/**
 * Validate + normalize registrant contact. Returns the cleaned contact or a
 * coded error. The country must be ISO alpha-2 (the registrar's registry
 * requirement); the phone MUST be E.164 (+<CC><number>, 7–15 digits) — the
 * Vercel registrar rejects anything else, and such a rejection would land
 * AFTER the money was taken (audit B7).
 */
export function validateContact(
  input: ContactInput
): { ok: true; contact: DomainContactShape } | { ok: false; error: string } {
  if (!input || typeof input !== "object") return { ok: false, error: "CONTACT_INVALID" };
  for (const key of REQUIRED_CONTACT) {
    if (!isNonEmptyString(input[key])) return { ok: false, error: `CONTACT_${key.toUpperCase()}_REQUIRED` };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(input.email))) return { ok: false, error: "CONTACT_EMAIL_INVALID" };
  if (!/^[A-Za-z]{2}$/.test(String(input.country).trim())) return { ok: false, error: "CONTACT_COUNTRY_INVALID" };
  // E.164: strip formatting (spaces, dashes, parens, dots), then require the
  // strict +CC… shape. Store the NORMALIZED form (no spaces/punctuation).
  const phoneRaw = String(input.phone).trim();
  const phone = phoneRaw.replace(/[\s().\-]/g, "");
  if (!/^\+[1-9]\d{6,14}$/.test(phone)) return { ok: false, error: "CONTACT_PHONE_INVALID" };

  const contact: DomainContactShape = {
    firstName: String(input.firstName).trim().slice(0, 100),
    lastName: String(input.lastName).trim().slice(0, 100),
    email: String(input.email).trim().toLowerCase(),
    phone,
    address1: String(input.address1).trim().slice(0, 200),
    city: String(input.city).trim().slice(0, 100),
    zip: String(input.zip).trim().slice(0, 20),
    country: String(input.country).trim().toUpperCase(),
  };
  for (const opt of ["address2", "state", "companyName", "fax"] as const) {
    const v = input[opt];
    if (isNonEmptyString(v)) contact[opt] = v.trim().slice(0, 200);
  }
  return { ok: true, contact };
}

/**
 * Strip contact PII from an object tree before it is stored in
 * providerLogJson / sent to the client. Recurses arrays + objects.
 */
const CONTACT_KEYS = new Set([
  "contactInformation", "contact", "registrant", "firstName", "lastName",
  "email", "phone", "address1", "address2", "city", "state", "zip", "country",
  "companyName", "fax", "additional",
]);

export function redactContactDeep<T>(value: T): T {
  if (Array.isArray(value)) return value.map((v) => redactContactDeep(v)) as unknown as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = CONTACT_KEYS.has(k) ? "[redacted]" : redactContactDeep(v);
    }
    return out as unknown as T;
  }
  return value;
}

/** Bump years into the registrar-accepted range (bounded by TLD policy). */
export function clampYears(years: unknown, min: number, max: number): number | null {
  const n = typeof years === "number" ? Math.floor(years) : NaN;
  if (!Number.isFinite(n) || n < min || n > max || n > 10) return null;
  return n;
}
