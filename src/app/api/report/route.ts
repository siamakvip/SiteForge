import type { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { allow, clientIp } from "@/lib/rate-limit";

/**
 * Phase 4: abuse report for a published site (roadmap risk 1 — the report
 * mechanism must exist BEFORE public hosting scales). Public endpoint,
 * strict caps, honeypot `hp`.
 */
export async function POST(req: NextRequest) {
  // Rate limit: anonymous public endpoint — throttle report spam per IP.
  if (!allow(`report:${clientIp(req)}`, 5, 10 * 60_000)) {
    return new Response(null, { status: 204 });
  }

  const body = (await req.json().catch(() => null)) as {
    url?: string;
    email?: string;
    details?: string;
    hp?: string;
  } | null;

  const url = (body?.url ?? "").trim().slice(0, 300);
  const details = (body?.details ?? "").trim().slice(0, 3000);
  const email = (body?.email ?? "").trim().slice(0, 200);

  if (!url || !details) return new Response(null, { status: 204 });
  if (body?.hp) return new Response(null, { status: 204 }); // bot — pretend ok
  if (email && !/.+@.+\..+/.test(email)) return new Response(null, { status: 204 });

  await db.abuseReport.create({
    data: { url, details, email: email || null },
  });
  return new Response(null, { status: 204 });
}
