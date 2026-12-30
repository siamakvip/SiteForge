import type { NextRequest } from "next/server";
import { ingestWebhook } from "@/modules/finance/webhooks";

/**
 * POST /api/webhooks/payments/[provider] — provider webhook receiver.
 *
 * Trust model: the ONLY authentication is the provider signature (Stripe
 * `Stripe-Signature` / Dodo Standard-Webhooks headers), verified inside the
 * adapter over the RAW body. Invalid signatures answer 400 without storing
 * anything. Valid events are stored FIRST (unique provider+eventId), then
 * processed; a processing failure answers 5xx so the provider retries, and
 * exhausted attempts land in the admin-visible DLQ (PaymentEvent DEAD).
 */
export async function POST(req: NextRequest, ctx: { params: Promise<{ provider: string }> }) {
  const { provider } = await ctx.params;
  const rawBody = await req.text();
  const headers: Record<string, string> = {};
  req.headers.forEach((value, key) => {
    headers[key] = value;
  });

  const result = await ingestWebhook(provider, { rawBody, headers }).catch((e): { ok: boolean; error?: string; duplicate?: boolean; handled?: string } => ({
    ok: false,
    error: e instanceof Error ? e.message : "ingestion failed",
  }));

  if (!result.ok) {
    // Signature/config problems are permanent 4xx; processing failures are
    // 5xx (provider retry). We cannot fully distinguish here without the
    // error shape — signature failures carry no event row, so 400 is safe
    // for them; anything that got past verification rethrowing is 500.
    const isSignatureIssue = /signature|webhookSecret|webhookKey|constructEvent|unwrap/i.test(result.error ?? "");
    return Response.json({ error: result.error ?? "rejected" }, { status: isSignatureIssue ? 400 : 500 });
  }
  return Response.json({ ok: true, duplicate: result.duplicate ?? false, handled: result.handled ?? null });
}
