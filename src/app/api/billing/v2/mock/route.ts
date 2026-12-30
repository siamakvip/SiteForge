import type { NextRequest } from "next/server";
import { bad } from "@/lib/api";
import { db } from "@/lib/db";
import { assertMockAllowed, scriptMockOutcome } from "@/modules/finance/adapters/mock";
import { syncTransaction } from "@/modules/finance/payments-core";

/**
 * DEV/TEST-ONLY mock decision page + settle endpoint (FINANCE_TEST_ADAPTER=1
 * AND non-production; the route REFUSES otherwise — defense in depth with the
 * adapter registry). GET renders the fake gateway page; POST records the
 * decision with the provider, then syncTransaction PULLS the (mock) provider
 * status — the exact same settlement path a real webhook/sync uses. Nothing
 * here is special-cased settlement logic.
 */
export async function GET(req: NextRequest) {
  try {
    assertMockAllowed();
  } catch {
    return bad("mock checkout disabled", 403, "FIN_TEST_ADAPTER_REFUSED");
  }
  const url = new URL(req.url);
  const tx = url.searchParams.get("tx") ?? "";
  const amount = url.searchParams.get("amount") ?? "";
  const currency = url.searchParams.get("currency") ?? "";
  const order = url.searchParams.get("order") ?? "";
  return new Response(
    `<!doctype html><html><body style="font-family:sans-serif;background:#0f172a;color:#fff;display:grid;place-items:center;min-height:100vh">
    <div style="border:1px solid #334155;border-radius:16px;padding:32px;max-width:420px">
      <p style="color:#fbbf24;font-weight:700">⚠ DEV MOCK GATEWAY — NOT A REAL PAYMENT</p>
      <p>Order <strong>${order}</strong></p>
      <p>Amount: <strong>${amount} ${currency}</strong></p>
      <form method="post" action="/api/billing/v2/mock">
        <input type="hidden" name="tx" value="${tx}" />
        <button name="decision" value="pay" style="background:#22c55e;color:#04220f;padding:10px 18px;border:0;border-radius:8px;font-weight:700;margin:4px">Pay (succeed)</button>
        <button name="decision" value="fail" style="background:#ef4444;color:#3b0a0a;padding:10px 18px;border:0;border-radius:8px;font-weight:700;margin:4px">Fail payment</button>
      </form>
    </div></body></html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8" } }
  );
}

export async function POST(req: NextRequest) {
  try {
    assertMockAllowed();
  } catch {
    return bad("mock checkout disabled", 403, "FIN_TEST_ADAPTER_REFUSED");
  }
  const form = await req.formData().catch(() => null);
  const tx = (form?.get("tx") as string | null) ?? "";
  const decision = (form?.get("decision") as string | null) ?? "";
  if (!tx || !["pay", "fail"].includes(decision)) {
    return bad("tx + decision(pay|fail) required", 400, "FIN_MOCK_INVALID");
  }
  const txRow = await db.paymentTransaction.findUnique({ where: { id: tx }, select: { id: true, orderId: true, providerRef: true } });
  if (!txRow?.providerRef) return bad("transaction not found", 404, "FIN_TXN_NOT_FOUND");

  // Script the mock provider, then pull its status through the REAL sync path.
  scriptMockOutcome(txRow.providerRef, decision === "pay" ? "succeed" : "fail");
  await syncTransaction(tx).catch(() => undefined);
  const url = new URL(req.url);
  return Response.redirect(new URL(`/dashboard/billing/orders/${txRow.orderId}?payment=${decision === "pay" ? "return" : "failed"}`, url.origin), 303);
}
