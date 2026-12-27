// Minimal in-process fixed-window rate limiter (Phase 0 — basic security).
//
// Scope: single server instance. Phase 3 (queue/observability) moves this to
// Redis so limits hold across replicas; the call sites keep the same shape.
//
// Best-effort by design: it throttles credential stuffing and wizard abuse,
// it is not an anti-DDoS layer (that belongs to the reverse proxy).

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

// Opportunistic cleanup so the map cannot grow unbounded.
function sweep(now: number) {
  if (buckets.size < 512) return;
  for (const [k, b] of buckets) {
    if (b.resetAt <= now) buckets.delete(k);
  }
}

/** True when the request is ALLOWED; false when the window is exhausted. */
export function allow(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  sweep(now);
  const b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (b.count >= limit) return false;
  b.count += 1;
  return true;
}

/** Client IP from proxy headers (X-Forwarded-For first hop) or the request. */
export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "local";
}
