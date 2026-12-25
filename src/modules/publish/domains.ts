// Phase 4 (roadmap): custom domains — connect a domain the owner controls to
// a published site. Verification model (same shape as ACME/DNS challenges,
// but strictly read-only for us):
//
//   the owner creates   TXT  _siteforge.<domain>   "sf-verify <token>"
//   we look it up with  dns.resolveTxt and match the token
//
// SSL issuance stays at the reverse-proxy layer (Plesk/Let's Encrypt) — see
// docs/RUNBOOK.md "Custom domains". The DNS resolver is injectable so unit
// tests never touch the network.

import { resolveTxt } from "dns/promises";
import { randomBytes } from "crypto";
import { db } from "@/lib/db";
import { getSiteForOwnerOrAdmin } from "@/modules/builder/site-service";

export const MAX_DOMAINS_PER_SITE = 3;

/** Lowercase, host-only normalization; null when the input is not a domain. */
export function normalizeDomain(input: string): string | null {
  let v = (input ?? "").trim().toLowerCase();
  if (!v) return null;
  v = v.replace(/^[a-z][a-z0-9+.-]*:\/\//, ""); // strip scheme
  v = v.split("/")[0] ?? ""; // strip path
  v = v.split(":")[0] ?? ""; // strip port
  v = v.replace(/\.+$/, ""); // trailing dot (FQDN form)
  if (v.length === 0 || v.length > 253) return null;
  // No wildcard, no underscore labels, per-label ≤63 chars.
  if (!/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/.test(v)) return null;
  return v;
}

/** The TXT record name the owner must create. */
export function txtRecordName(domain: string): string {
  return `_siteforge.${domain}`;
}

/** Human-readable TXT record value (token is stored raw in the DB). */
export function txtRecordValue(token: string): string {
  return `sf-verify ${token}`;
}

/** Match a token inside resolved TXT records (each record = string[] chunks). */
export function txtRecordsContain(records: string[][] | undefined, token: string): boolean {
  if (!Array.isArray(records)) return false;
  return records.some((chunks) => Array.isArray(chunks) && chunks.join("").trim() === token);
}

export type SiteDomainRow = {
  id: string;
  domain: string;
  status: string;
  verificationToken: string;
  verifiedAt: Date | null;
  lastCheckedAt: Date | null;
  createdAt: Date;
};

export async function listDomains(siteId: string, user: { id: string; role: string }): Promise<SiteDomainRow[]> {
  const site = await getSiteForOwnerOrAdmin(siteId, user);
  if (!site) throw new Error("SITE_NOT_FOUND");
  const rows = await db.siteDomain.findMany({ where: { siteId }, orderBy: { createdAt: "asc" } });
  return rows;
}

export async function addDomain(
  siteId: string,
  user: { id: string; role: string },
  rawDomain: string
): Promise<SiteDomainRow> {
  const site = await getSiteForOwnerOrAdmin(siteId, user);
  if (!site) throw new Error("SITE_NOT_FOUND");

  const domain = normalizeDomain(rawDomain);
  if (!domain) throw new Error("INVALID_DOMAIN");

  const count = await db.siteDomain.count({ where: { siteId } });
  if (count >= MAX_DOMAINS_PER_SITE) throw new Error("DOMAIN_LIMIT_REACHED");

  const taken = await db.siteDomain.findUnique({ where: { domain }, select: { id: true } });
  if (taken) throw new Error("DOMAIN_TAKEN");

  return db.siteDomain.create({
    data: { siteId, domain, status: "PENDING", verificationToken: `sf${randomBytes(16).toString("hex")}` },
  });
}

export type VerifyOutcome = SiteDomainRow & { reason?: string };

/**
 * Re-check DNS for the domain's TXT record. Pure read — we never write DNS.
 * The resolver is injectable for tests.
 */
export async function verifyDomain(
  siteId: string,
  domainId: string,
  user: { id: string; role: string },
  resolve: (name: string) => Promise<string[][]> = resolveTxt
): Promise<VerifyOutcome> {
  const site = await getSiteForOwnerOrAdmin(siteId, user);
  if (!site) throw new Error("SITE_NOT_FOUND");

  const row = await db.siteDomain.findFirst({ where: { id: domainId, siteId } });
  if (!row) throw new Error("DOMAIN_NOT_FOUND");

  const now = new Date();
  let verified = false;
  let reason: string | undefined;

  try {
    const records = await resolve(txtRecordName(row.domain));
    verified = txtRecordsContain(records, row.verificationToken);
    if (!verified) reason = "TXT_NOT_FOUND";
  } catch (e) {
    reason = "DNS_LOOKUP_FAILED";
    void e;
  }

  const updated = await db.siteDomain.update({
    where: { id: row.id },
    data: {
      status: verified ? "VERIFIED" : "FAILED",
      verifiedAt: verified ? now : null,
      lastCheckedAt: now,
    },
  });
  return { ...updated, reason };
}

export async function removeDomain(siteId: string, domainId: string, user: { id: string; role: string }) {
  const site = await getSiteForOwnerOrAdmin(siteId, user);
  if (!site) throw new Error("SITE_NOT_FOUND");
  const row = await db.siteDomain.findFirst({ where: { id: domainId, siteId }, select: { id: true } });
  if (!row) throw new Error("DOMAIN_NOT_FOUND");
  await db.siteDomain.delete({ where: { id: row.id } });
  return { ok: true };
}

/**
 * Host → site resolution used by the site-bridge (custom-domain traffic).
 * Only VERIFIED domains of PUBLISHED, non-deleted sites resolve.
 */
export async function loadSiteIdForHost(host: string): Promise<string | null> {
  const row = await db.siteDomain.findUnique({
    where: { domain: host.toLowerCase() },
    include: { site: { select: { id: true, published: true, status: true } } },
  });
  if (!row || row.status !== "VERIFIED") return null;
  if (!row.site.published || row.site.status === "DELETED") return null;
  return row.site.id;
}
