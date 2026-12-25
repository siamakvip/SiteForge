// Phase 4 (roadmap): per-site visitor analytics.
// One PageView row per public page view (preview/dashboard views are never
// recorded — only public routes call recordView). Aggregation happens in JS
// over the window's rows: MVP volumes make this the simplest correct option,
// and it keeps SQL portable.

import { db } from "@/lib/db";
import { loadPublicSiteBySlug } from "@/modules/publish/public-view";

const MAX_LEN = 300;

function cleanPath(raw: string | undefined): string | null {
  const v = (raw ?? "").slice(0, MAX_LEN);
  if (!v.startsWith("/")) return null;
  return v;
}

/** Referrer is reduced to its host (privacy: drop full URL + query). */
function referrerHost(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    return u.host.slice(0, MAX_LEN);
  } catch {
    return null;
  }
}

export async function recordView(
  publicSlug: string,
  rawPath: string | undefined,
  rawReferrer: string | undefined,
  host: string | undefined
): Promise<boolean> {
  const site = await loadPublicSiteBySlug(publicSlug);
  if (!site) return false;
  const path = cleanPath(rawPath) ?? "/";
  const referrer = referrerHost(rawReferrer);
  await db.pageView.create({
    data: {
      siteId: site.id,
      path,
      referrer,
      host: (host ?? "").slice(0, MAX_LEN) || null,
    },
  });
  return true;
}

export type ViewStats = {
  total: number;
  days: { day: string; count: number }[];
  topPaths: { path: string; count: number }[];
  topReferrers: { referrer: string; count: number }[];
};

function dayKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export async function getViewStats(siteId: string, days = 14): Promise<ViewStats> {
  const since = new Date(Date.now() - Math.min(Math.max(days, 1), 90) * 24 * 60 * 60 * 1000);
  const rows = await db.pageView.findMany({
    where: { siteId, createdAt: { gte: since } },
    select: { path: true, referrer: true, createdAt: true },
  });

  const byDay = new Map<string, number>();
  const byPath = new Map<string, number>();
  const byReferrer = new Map<string, number>();

  // Pre-seed the day axis so the chart never shows gaps.
  for (let i = Math.min(Math.max(days, 1), 90) - 1; i >= 0; i--) {
    byDay.set(dayKey(new Date(Date.now() - i * 24 * 60 * 60 * 1000)), 0);
  }

  for (const r of rows) {
    byDay.set(dayKey(r.createdAt), (byDay.get(dayKey(r.createdAt)) ?? 0) + 1);
    byPath.set(r.path, (byPath.get(r.path) ?? 0) + 1);
    if (r.referrer) byReferrer.set(r.referrer, (byReferrer.get(r.referrer) ?? 0) + 1);
  }

  const top = (m: Map<string, number>, n: number) =>
    [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);

  return {
    total: rows.length,
    days: [...byDay.entries()].map(([day, count]) => ({ day, count })),
    topPaths: top(byPath, 6).map(([path, count]) => ({ path, count })),
    topReferrers: top(byReferrer, 6).map(([referrer, count]) => ({ referrer, count })),
  };
}
