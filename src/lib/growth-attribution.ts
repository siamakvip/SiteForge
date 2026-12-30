"use client";

// Growth attribution capture (client helper, 0.18.0).
//
// Offer CTAs carry `?growth=<eventId>` (generated server-side by the growth
// service). This helper captures the parameter once per tab (sessionStorage),
// scrubs it from the address bar (no copy-paste leaking, no re-attaching on
// unrelated navigation), and hands it to the order-creation calls — the
// SERVER re-validates ownership/window/product binding, so a stale, forged
// or foreign id can never attribute anything (it is silently dropped).
//
// Retention: 24h client-side memory cap; the authoritative claim window is
// the server's Setting.growthAttributionWindowHours (default 72h).

const STORAGE_KEY = "sf.growthAttribution.v1";
const CLIENT_RETENTION_MS = 24 * 3600 * 1000;
const EVENT_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;

export function captureGrowthAttributionFromUrl(): void {
  if (typeof window === "undefined") return;
  try {
    const url = new URL(window.location.href);
    const raw = url.searchParams.get("growth");
    if (!raw || !EVENT_ID_RE.test(raw)) return;
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ eventId: raw, at: Date.now() }));
    url.searchParams.delete("growth");
    window.history.replaceState(window.history.state ?? null, "", url.toString());
  } catch {
    /* storage disabled — attribution is optional analytics, ignore */
  }
}

/** The captured eventId for THIS tab, or null. */
export function getGrowthAttributionEventId(): string | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as { eventId?: unknown; at?: unknown };
    if (typeof parsed.eventId !== "string" || !EVENT_ID_RE.test(parsed.eventId)) return undefined;
    if (typeof parsed.at !== "number" || Date.now() - parsed.at > CLIENT_RETENTION_MS) {
      sessionStorage.removeItem(STORAGE_KEY);
      return undefined;
    }
    return parsed.eventId;
  } catch {
    return undefined;
  }
}
