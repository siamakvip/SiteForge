import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { ok, errorResponse, bad } from "@/lib/api";
import { db } from "@/lib/db";
import { getSystemSettings, updateSystemSettings } from "@/modules/ai-gateway/config";
import { listRegisteredProviders } from "@/modules/domains/adapters";
import { resolveDomainAdapter, requireAdapter } from "@/modules/domains/adapters";

/**
 * Domain feature settings (admin):
 *   GET  → settings + registered providers + TLD policies (+ live capability probe)
 *   PUT  → { domainProvider, domainMarkupPct, domainSearchTtlSeconds,
 *            domainRenewalWarningDays, domainAutoRenewDefault,
 *            refreshTlds?: boolean }
 * refreshTlds pulls the provider's REAL supported-TLD catalog into TldPolicy
 * rows (never hand-invented), preserving admin markup overrides.
 */
export async function GET() {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  try {
    const settings = await getSystemSettings();
    const tlds = await db.tldPolicy.findMany({ orderBy: { tld: "asc" } });
    const resolution = await resolveDomainAdapter();
    const capabilities = resolution.ok ? Array.from(resolution.adapter.capabilities) : [];
    return ok({
      settings: settings ? {
        domainProvider: settings.domainProvider,
        domainMarkupPct: settings.domainMarkupPct,
        domainSearchTtlSeconds: settings.domainSearchTtlSeconds,
        domainRenewalWarningDays: settings.domainRenewalWarningDays,
        domainAutoRenewDefault: settings.domainAutoRenewDefault,
        domainSweepAt: settings.domainSweepAt,
      } : null,
      registeredProviders: listRegisteredProviders(),
      providerOk: resolution.ok,
      providerError: resolution.ok ? null : resolution.error,
      capabilities,
      tlds,
    });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function PUT(req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  const body = (await req.json().catch(() => null)) as {
    domainProvider?: unknown;
    domainMarkupPct?: unknown;
    domainSearchTtlSeconds?: unknown;
    domainRenewalWarningDays?: unknown;
    domainAutoRenewDefault?: unknown;
    refreshTlds?: unknown;
  } | null;
  if (!body) return bad("body required.", 400, "INVALID_PAYLOAD");

  const clampInt = (v: unknown, min: number, max: number): number | undefined => {
    const n = typeof v === "number" ? Math.round(v) : NaN;
    return Number.isFinite(n) && n >= min && n <= max ? n : undefined;
  };

  try {
    const patch: Record<string, unknown> = {};
    if ("domainProvider" in body) {
      const p = typeof body.domainProvider === "string" ? body.domainProvider.trim().toLowerCase() : null;
      if (p && !listRegisteredProviders().includes(p)) {
        return bad(`Unknown provider "${p}".`, 400, "DOMAINS_PROVIDER_UNKNOWN");
      }
      patch.domainProvider = p || null;
    }
    const markup = clampInt(body.domainMarkupPct ?? undefined, 0, 1000);
    if (markup !== undefined) patch.domainMarkupPct = markup;
    const ttl = clampInt(body.domainSearchTtlSeconds ?? undefined, 0, 86400);
    if (ttl !== undefined) patch.domainSearchTtlSeconds = ttl;
    const warn = clampInt(body.domainRenewalWarningDays ?? undefined, 1, 365);
    if (warn !== undefined) patch.domainRenewalWarningDays = warn;
    if (typeof body.domainAutoRenewDefault === "boolean") patch.domainAutoRenewDefault = body.domainAutoRenewDefault;

    if (Object.keys(patch).length > 0) {
      await updateSystemSettings(patch);
    }

    let refreshedTlds: number | null = null;
    if (body.refreshTlds === true) {
      const resolution = await resolveDomainAdapter();
      if (!resolution.ok) return errorResponse(Object.assign(new Error(resolution.error), { code: resolution.error }));
      const adapter = requireAdapter(resolution);
      const tlds = await adapter.getSupportedTlds();
      refreshedTlds = tlds.length;
      for (const tld of tlds) {
        await db.tldPolicy.upsert({
          where: { tld },
          update: { provider: adapter.provider },
          create: { tld, provider: adapter.provider, supported: true },
        });
      }
    }

    return ok({ ok: true, refreshedTlds });
  } catch (e) {
    return errorResponse(e);
  }
}
