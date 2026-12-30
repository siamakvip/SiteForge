// Reconciliation (spec §12): automated difference checks. Every finding is a
// REPORT row — differences are never "fixed" by silent mutation; an admin
// resolves each finding WITH a note and the action is audited.

import { db } from "@/lib/db";
import { normalizeCurrency } from "./currency";
import { walletHeldInvariant, walletBalances } from "./wallet";
import { recordFinEvent, FIN_EVENT_TYPES } from "./events";
import { resolveProvider } from "./adapters";
import { resolveMockProvider } from "./adapters";

export type ReconFinding = {
  code: string;
  severity: "info" | "warning" | "critical";
  subject: string; // id of the offending row
  detail: Record<string, unknown>;
};

/**
 * Run ALL difference checks. Pure database reading — writes nothing except
 * recon event records when differences exist.
 */
export async function runReconciliation(scope = 500): Promise<{ findings: ReconFinding[]; checkedAt: string }> {
  const findings: ReconFinding[] = [];

  // 1. Successful payments without a completed/advanced order (order paid
  //    amount must reflect every settled tx).
  const settledTx = await db.paymentTransaction.findMany({
    where: { status: "SUCCEEDED" },
    orderBy: { createdAt: "desc" },
    take: scope,
    select: { id: true, orderId: true, paidMinor: true, provider: true },
  });
  const orderIds = [...new Set(settledTx.map((t) => t.orderId))];
  const orders = await db.order.findMany({
    where: { id: { in: orderIds } },
    select: { id: true, paidMinor: true, totalMinor: true, status: true },
  });
  const orderById = new Map(orders.map((o) => [o.id, o]));
  for (const t of settledTx) {
    const order = orderById.get(t.orderId);
    if (!order) {
      findings.push({ code: "TX_WITHOUT_ORDER", severity: "critical", subject: t.id, detail: { orderId: t.orderId } });
      continue;
    }
    if (order.paidMinor > order.totalMinor) {
      findings.push({
        code: "ORDER_OVERPAID",
        severity: "critical",
        subject: order.id,
        detail: { paid: order.paidMinor.toString(), total: order.totalMinor.toString() },
      });
    }
  }

  // 2. Orders marked paid without any settled payment backing them.
  const paidOrders = await db.order.findMany({
    where: { paymentStatus: { in: ["PAID", "PARTIALLY_PAID"] }, paidMinor: { gt: 0 } },
    orderBy: { createdAt: "desc" },
    take: scope,
    select: { id: true, paidMinor: true },
  });
  const txSumByOrder = new Map<string, bigint>();
  for (const t of settledTx) {
    txSumByOrder.set(t.orderId, (txSumByOrder.get(t.orderId) ?? 0n) + t.paidMinor);
  }
  for (const o of paidOrders) {
    const settled = txSumByOrder.get(o.id) ?? 0n;
    if (settled < o.paidMinor) {
      findings.push({
        code: "PAID_ORDER_WITHOUT_PAYMENT",
        severity: "critical",
        subject: o.id,
        detail: { claimed: o.paidMinor.toString(), settledTxSum: settled.toString() },
      });
    }
  }

  // 3. Duplicate webhook deliveries processed twice (same event id, both
  //    PROCESSED) — the unique constraint makes this impossible; the check
  //    documents the invariant instead of trusting it silently.
  const dupes = await db.$queryRaw<Array<{ provider: string; event_id: string; n: bigint }>>`
    SELECT provider, "eventId" AS event_id, COUNT(*)::bigint AS n
    FROM "PaymentEvent"
    WHERE status = 'PROCESSED'
    GROUP BY provider, "eventId"
    HAVING COUNT(*) > 1
    LIMIT 50`;
  for (const d of dupes) {
    findings.push({
      code: "DUPLICATE_EVENT_PROCESSED",
      severity: "critical",
      subject: `${d.provider}:${d.event_id}`,
      detail: { count: Number(d.n) },
    });
  }

  // 4. Pending provider transactions abandoned long enough to need a sync.
  const stalePending = await db.paymentTransaction.findMany({
    where: {
      status: { in: ["PENDING", "PROCESSING"] },
      method: "PROVIDER",
      createdAt: { lt: new Date(Date.now() - 2 * 3600 * 1000) },
      lastSyncAt: null,
    },
    take: 100,
    select: { id: true, provider: true, createdAt: true },
  });
  for (const t of stalePending) {
    findings.push({
      code: "STALE_PENDING_TX",
      severity: "warning",
      subject: t.id,
      detail: { provider: t.provider, createdAt: t.createdAt.toISOString(), action: "run PAYMENT_SYNC job" },
    });
  }

  // 5. Refunds exceeding provider-side reality (aggregate bound).
  const refundSums = await db.refundRecord.groupBy({
    by: ["txId"],
    where: { status: { in: ["PENDING", "SUCCEEDED"] } },
    _sum: { amountMinor: true },
  });
  const txRows = await db.paymentTransaction.findMany({
    where: { id: { in: refundSums.map((r) => r.txId) } },
    select: { id: true, paidMinor: true },
  });
  const paidById = new Map(txRows.map((t) => [t.id, t.paidMinor]));
  for (const r of refundSums) {
    const paid = paidById.get(r.txId) ?? 0n;
    if ((r._sum.amountMinor ?? 0n) > paid) {
      findings.push({
        code: "REFUND_EXCEEDS_PAID",
        severity: "critical",
        subject: r.txId,
        detail: { refunded: (r._sum.amountMinor ?? 0n).toString(), paid: paid.toString() },
      });
    }
  }

  // 6. Wallet held-funds invariant (HELD ledger balance = Σ RESERVED).
  const walletUsers = await db.walletReservation.findMany({
    where: { status: "RESERVED" },
    distinct: ["userId", "currency"],
    select: { userId: true, currency: true },
  });
  for (const w of walletUsers) {
    const cur = normalizeCurrency(w.currency);
    const check = await walletHeldInvariant(db as never, w.userId, cur);
    if (!check.consistent) {
      findings.push({
        code: "WALLET_HELD_MISMATCH",
        severity: "critical",
        subject: `wallet:${w.userId}:${cur}`,
        detail: { ledgerHeld: check.heldLedgerMinor.toString(), reservationsSum: check.heldReservationsMinor.toString() },
      });
    }
  }

  // 7. Negative wallet balances (must be impossible — guard math bugs).
  const accounts = await db.ledgerAccount.findMany({
    where: { code: { startsWith: "WALLET:" } },
    select: { id: true, code: true, currency: true },
    take: 5000,
  });
  for (const acc of accounts) {
    const agg = await db.journalLine.aggregate({
      where: { accountId: acc.id },
      _sum: { creditMinor: true, debitMinor: true },
    });
    const balance = (agg._sum.creditMinor ?? 0n) - (agg._sum.debitMinor ?? 0n);
    if (balance < 0n) {
      findings.push({
        code: "WALLET_NEGATIVE_BALANCE",
        severity: "critical",
        subject: acc.code,
        detail: { balance: balance.toString() },
      });
    }
  }

  // 8. Unbalanced journal entries (Σdebit ≠ Σcredit) — the ledger invariant.
  const unbalanced = await db.$queryRaw<Array<{ id: string; debit: string; credit: string }>>`
    SELECT e.id, SUM(l."debitMinor")::text AS debit, SUM(l."creditMinor")::text AS credit
    FROM "JournalEntry" e
    JOIN "JournalLine" l ON l."entryId" = e.id
    GROUP BY e.id
    HAVING SUM(l."debitMinor") <> SUM(l."creditMinor")
    LIMIT 50`;
  for (const u of unbalanced) {
    findings.push({
      code: "UNBALANCED_JOURNAL_ENTRY",
      severity: "critical",
      subject: u.id,
      detail: { debit: u.debit, credit: u.credit },
    });
  }

  if (findings.length > 0) {
    for (const f of findings.slice(0, 20)) {
      await recordFinEvent({
        type: FIN_EVENT_TYPES.RECON_DIFFERENCE,
        detail: { code: f.code, subject: f.subject, ...f.detail },
      }).catch(() => undefined);
    }
  }

  return { findings, checkedAt: new Date().toISOString() };
}

/** Resolve a finding WITH a documented action (never a silent mutation). */
export async function resolveFinding(
  actor: { id: string; role: string },
  input: { code: string; subject: string; action: string; note: string }
): Promise<{ resolved: boolean }> {
  if (actor.role !== "ADMIN") throw new Error("FIN_FORBIDDEN");
  if (!input.note.trim()) throw new Error("FIN_RECON_NOTE_REQUIRED");
  // The action is DECLARATIVE — it is recorded and executed only when it
  // matches a supported, auditable correction (e.g. refund to wallet).
  await recordFinEvent({
    type: FIN_EVENT_TYPES.RECON_RESOLVED,
    actorId: actor.id,
    actorRole: "ADMIN",
    detail: { code: input.code, subject: input.subject, action: input.action, note: input.note },
  });
  return { resolved: true };
}

/** Provider-side balance probe for a single transaction (admin tool). */
export async function probeProviderPayment(txId: string, actor: { id: string; role: string }) {
  if (actor.role !== "ADMIN") throw new Error("FIN_FORBIDDEN");
  const txRow = await db.paymentTransaction.findUnique({ where: { id: txId } });
  if (!txRow || !txRow.providerRef) return { ok: false, detail: "no provider reference" };
  const resolution = txRow.provider === "mock" ? resolveMockProvider() : await resolveProvider(txRow.provider);
  const normalized = await resolution.adapter.retrievePayment(txRow.providerRef);
  return {
    ok: true,
    internal: { status: txRow.status, amountMinor: txRow.amountMinor.toString() },
    provider: {
      status: normalized.status,
      paidAmountMinor: normalized.paidAmountMinor !== undefined ? normalized.paidAmountMinor.toString() : null,
      providerPaymentRef: normalized.providerPaymentRef ?? null,
    },
    consistent: normalized.status === "succeeded" ? txRow.status === "SUCCEEDED" : true,
  };
}
