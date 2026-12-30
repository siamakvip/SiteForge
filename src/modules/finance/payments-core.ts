// Payment Core (spec §6): checkout orchestration, idempotent settlement,
// provider sync and refunds. NOTHING here knows Stripe/Dodo shapes — only
// the Normalized* contract. Payment state and fulfillment state are separate.
//
// Concurrency contract: every WALLET mutation runs under the per-(user,
// currency) advisory lock; order/invoice state transitions happen inside the
// SAME transaction as the mutation that justifies them. Provisioning runs
// AFTER commit — a handler crash can never roll back a real payment.

import { db } from "@/lib/db";
import { finErr } from "./errors";
import { assertTransition, assertRefundAllowed } from "./state";
import { recordFinEvent, FIN_EVENT_TYPES } from "./events";
import { applyPaymentToOrder, applyRefundToOrder, assertOrderAccess, setFulfillment } from "./orders";
import { ensureInvoiceForOrder, finalizeInvoice, applyInvoicePaymentTx } from "./invoices";
import {
  captureReservation,
  releaseReservation,
  reserveForOrder,
  withWalletLock,
  payFromWallet,
  creditRefundToWallet,
} from "./wallet";
import { runOrderProvisioning } from "./provisioning";
import { resolveProvider, resolvePreferredProvider, resolveMockProvider } from "./adapters";
import { safeFinalizeGrowthAttribution, safeRevertGrowthAttributionIfFullyRefunded } from "@/modules/growth/attribution";
import type { NormalizedRefund, NormalizedWebhookEvent } from "./types";

type Tx = import("@/generated/prisma/client").Prisma.TransactionClient;

/** How long a provider checkout session may sit PENDING before a new attempt
 * for the SAME provider may replace it (checkout-resume pattern). */
const STALE_CHECKOUT_MS = 60 * 60 * 1000;

const UNRESOLVED_STATUSES = ["PENDING", "PROCESSING"] as const;

function baseUrlSafe(): string {
  try {
    const v = (process.env.PUBLIC_BASE_URL ?? "").trim().replace(/\/+$/, "");
    if (v) return v;
  } catch {
    /* fallthrough */
  }
  return "http://127.0.0.1:3000";
}

function isTopupOrder(order: { items: Array<{ metadataJson?: unknown }> }): boolean {
  return order.items.some((i) => ((i.metadataJson ?? {}) as { handler?: string }).handler === "wallet_credit");
}

// ---- checkout -----------------------------------------------------------------

export type CheckoutMethod =
  | { method: "provider"; providerKey?: string } // explicit key or failover pick
  | { method: "wallet" }
  | { method: "split"; providerKey: string; walletPortionMinor: bigint };

export type CheckoutOutcome =
  | { mode: "redirect"; txId: string; redirectUrl: string; provider: string }
  | { mode: "paid"; txId: string; orderId: string };

/**
 * Wallet-only settlement: journal → tx row → order payment → invoice — all
 * in the caller's transaction (which MUST hold the wallet advisory lock via
 * withWalletLock(existingTx)).
 */
async function applyWalletSettlement(
  tx: Tx,
  input: { orderId: string; userId: string; currency: string; amountMinor: bigint; actorId: string }
): Promise<string> {
  const payment = await payFromWallet(tx, {
    userId: input.userId,
    currency: input.currency,
    amountMinor: input.amountMinor,
    orderId: input.orderId,
    actorId: input.actorId,
  });
  const walletTx = await tx.paymentTransaction.create({
    data: {
      userId: input.userId,
      orderId: input.orderId,
      method: "WALLET",
      provider: "wallet",
      status: "SUCCEEDED",
      currency: input.currency,
      amountMinor: input.amountMinor,
      paidMinor: input.amountMinor,
      completedAt: new Date(),
    },
    select: { id: true },
  });
  await applyPaymentToOrder(tx, { orderId: input.orderId, amountMinor: input.amountMinor, paymentTxnId: walletTx.id });
  const invoiceId = await ensureInvoiceForOrder(tx, input.orderId);
  await applyInvoicePaymentTx(tx, { invoiceId, amountMinor: input.amountMinor, paymentTxnId: walletTx.id });
  await recordFinEvent({
    type: FIN_EVENT_TYPES.WALLET_PAYMENT,
    userId: input.userId,
    orderId: input.orderId,
    txId: walletTx.id,
    detail: { amountMinor: input.amountMinor.toString(), entryId: payment.entryId },
  });
  return walletTx.id;
}

/**
 * Start (or resume) a checkout for the outstanding amount of an order.
 *
 * Rules (spec §6):
 *  - Fresh provider session ONLY when no UNRESOLVED checkout exists; a stale
 *    same-provider session (> STALE_CHECKOUT_MS) is expired deterministically
 *    and replaced; a fresh same-provider session returns the SAME redirect
 *    (idempotent resume — never a second live session).
 *  - Failover to a different provider only when no checkout is UNRESOLVED.
 *  - Wallet/split reserve funds atomically under the wallet lock; capture on
 *    settlement, release on failure. Topup orders refuse wallet funding.
 */
export async function startOrderCheckout(
  viewer: { id: string; role: string },
  orderId: string,
  method: CheckoutMethod
): Promise<CheckoutOutcome> {
  const probe = await db.order.findUnique({ where: { id: orderId }, select: { id: true, userId: true } });
  assertOrderAccess(probe, viewer);

  const outcome = await db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true, transactions: true } });
    if (!order) throw finErr.notFound("ORDER");
    const outstanding = order.totalMinor - order.paidMinor;
    if (order.status !== "PENDING_PAYMENT") throw finErr.orderNotPayable();
    if (outstanding <= 0n) throw finErr.conflict("ORDER_ALREADY_PAID");

    const unresolvedProviderTx = order.transactions.find(
      (t) => t.method === "PROVIDER" && (UNRESOLVED_STATUSES as readonly string[]).includes(t.status)
    );

    // ---- wallet-only ----
    if (method.method === "wallet") {
      if (isTopupOrder(order)) throw finErr.invalid("WALLET_TOPUP_SOURCE");
      if (unresolvedProviderTx) throw finErr.conflict("CHECKOUT_PENDING");
      return { kind: "wallet" as const } as const;
    }

    // ---- provider / split ----
    const requestedKey = method.method === "split" ? method.providerKey : method.providerKey;
    const resolution =
      requestedKey === "mock"
        ? resolveMockProvider()
        : requestedKey
          ? await resolveProvider(requestedKey)
          : await resolvePreferredProvider(order.currency);

    if (resolution.currencies && !resolution.currencies.includes(order.currency)) {
      throw finErr.unsupportedCurrency(order.currency);
    }
    if (!resolution.adapter.getSupportedCurrencies().includes(order.currency)) {
      throw finErr.unsupportedCurrency(order.currency);
    }

    if (unresolvedProviderTx && unresolvedProviderTx.provider !== resolution.providerKey) {
      // Failover while another checkout is UNRESOLVED — forbidden (spec §6).
      throw finErr.conflict("CHECKOUT_PENDING");
    }
    if (
      unresolvedProviderTx &&
      unresolvedProviderTx.providerRef &&
      Date.now() - unresolvedProviderTx.createdAt.getTime() < STALE_CHECKOUT_MS
    ) {
      // Idempotent resume — same live session, no double checkout.
      return { kind: "resume" as const, txId: unresolvedProviderTx.id, provider: resolution.providerKey } as const;
    }
    if (unresolvedProviderTx) {
      assertTransition("payment", unresolvedProviderTx.status, "EXPIRED");
      await tx.paymentTransaction.update({
        where: { id: unresolvedProviderTx.id },
        data: { status: "EXPIRED" },
      });
      await releaseReservationIfAny(tx, unresolvedProviderTx.id);
      await recordFinEvent({
        type: FIN_EVENT_TYPES.PAYMENT_FAILED,
        userId: order.userId,
        orderId: order.id,
        txId: unresolvedProviderTx.id,
        detail: { reason: "stale checkout expired" },
      });
    }

    let walletPortion = 0n;
    if (method.method === "split") {
      walletPortion = method.walletPortionMinor;
      if (walletPortion < 0n || walletPortion > outstanding) throw finErr.invalid("SPLIT");
      if (walletPortion > 0n && isTopupOrder(order)) throw finErr.invalid("WALLET_TOPUP_SOURCE");
    }
    const providerAmount = outstanding - walletPortion;

    return {
      kind: "provider" as const,
      providerKey: resolution.providerKey,
      mode: resolution.mode,
      credentials: resolution.credentials,
      walletPortion,
      providerAmount,
      currency: order.currency,
    } as const;
  });

  // ---- wallet-only settle (single lock scope) ----
  if (outcome.kind === "wallet") {
    const txId = await withWalletLock(probe!.userId, (await db.order.findUnique({ where: { id: orderId }, select: { currency: true } }))?.currency ?? "USD", async (wtx) => {
      const order = await wtx.order.findUnique({ where: { id: orderId }, include: { transactions: true } });
      if (!order || order.status !== "PENDING_PAYMENT") throw finErr.orderNotPayable();
      const outstanding = order.totalMinor - order.paidMinor;
      if (outstanding <= 0n) throw finErr.conflict("ORDER_ALREADY_PAID");
      return applyWalletSettlement(wtx, {
        orderId,
        userId: order.userId,
        currency: order.currency,
        amountMinor: outstanding,
        actorId: viewer.id,
      });
    });
    await finalizeAfterSettlement(txId);
    return { mode: "paid", txId, orderId };
  }

  // ---- idempotent resume ----
  if (outcome.kind === "resume") {
    const row = await db.paymentTransaction.findUnique({ where: { id: outcome.txId }, select: { rawCheckoutJson: true } });
    const raw = (row?.rawCheckoutJson ?? {}) as { redirectUrl?: string };
    if (!raw.redirectUrl) throw finErr.providerFailed("stale resume without redirect");
    return { mode: "redirect", txId: outcome.txId, redirectUrl: raw.redirectUrl, provider: outcome.provider };
  }

  // ---- split reservation (own lock scope, before provider network I/O) ----
  let reservationId: string | null = null;
  if (outcome.walletPortion > 0n) {
    reservationId = await withWalletLock(probe!.userId, outcome.currency, async (wtx) => {
      const order = await wtx.order.findUnique({ where: { id: orderId }, select: { status: true, totalMinor: true, paidMinor: true } });
      if (!order || order.status !== "PENDING_PAYMENT") throw finErr.orderNotPayable();
      const outstanding = order.totalMinor - order.paidMinor;
      if (outcome.walletPortion > outstanding) throw finErr.invalid("SPLIT");
      const reservation = await reserveForOrder(wtx, {
        userId: probe!.userId,
        currency: outcome.currency,
        amountMinor: outcome.walletPortion,
        orderId,
        expiresAt: new Date(Date.now() + 24 * 3600 * 1000),
      });
      await recordFinEvent({
        type: FIN_EVENT_TYPES.WALLET_RESERVE,
        userId: probe!.userId,
        orderId,
        detail: { reservationId: reservation.reservationId, amountMinor: outcome.walletPortion.toString() },
      });
      return reservation.reservationId;
    });
  }

  const providerTxId = await db.paymentTransaction.create({
    data: {
      userId: probe!.userId,
      orderId,
      method: "PROVIDER",
      provider: outcome.providerKey,
      status: "PENDING",
      currency: outcome.currency,
      amountMinor: outcome.providerAmount,
      idempotencyKey: `chk_${orderId}_${outcome.providerKey}_${outcome.providerAmount}_${Date.now()}`,
      walletReservationId: reservationId,
    },
    select: { id: true },
  }).then((r) => r.id);

  await recordFinEvent({
    type: FIN_EVENT_TYPES.PAYMENT_INITIATED,
    userId: probe!.userId,
    orderId,
    txId: providerTxId,
    detail: { provider: outcome.providerKey, amountMinor: outcome.providerAmount.toString(), mode: outcome.mode, splitWalletMinor: outcome.walletPortion.toString() },
  });

  // Network I/O AFTER commit (checkout create may take seconds).
  try {
    const resolution =
      outcome.providerKey === "mock"
        ? resolveMockProvider()
        : await resolveProvider(outcome.providerKey);
    const base = baseUrlSafe();
    const orderRow = await db.order.findUnique({ where: { id: orderId }, select: { orderNumber: true } });
    const email = (await db.user.findUnique({ where: { id: probe!.userId }, select: { email: true } }))?.email ?? "";
    const normalized = await resolution.adapter.createCheckout({
      txId: providerTxId,
      orderId,
      orderNumber: orderRow?.orderNumber ?? orderId,
      amountMinor: outcome.providerAmount,
      currency: outcome.currency,
      description: `SiteForge order ${orderRow?.orderNumber ?? orderId}`,
      customerEmail: email,
      successUrl: `${base}/dashboard/billing/orders/${orderId}?payment=return`,
      cancelUrl: `${base}/dashboard/billing/orders/${orderId}?payment=cancelled`,
      metadata: { orderId },
    });
    await db.paymentTransaction.update({
      where: { id: providerTxId },
      data: {
        providerRef: normalized.providerRef,
        rawCheckoutJson: { redirectUrl: normalized.redirectUrl, ...(normalized.raw ?? {}) } as never,
      },
    });
    return { mode: "redirect", txId: providerTxId, redirectUrl: normalized.redirectUrl, provider: outcome.providerKey };
  } catch (e) {
    // Provider refused — deterministic failure: cancel tx + release the hold.
    await db.$transaction(async (tx) => {
      const txRow = await tx.paymentTransaction.findUnique({ where: { id: providerTxId } });
      if (!txRow) return;
      if ((UNRESOLVED_STATUSES as readonly string[]).includes(txRow.status)) {
        assertTransition("payment", txRow.status, "FAILED");
        await tx.paymentTransaction.update({
          where: { id: txRow.id },
          data: {
            status: "FAILED",
            failureCode: "PROVIDER_REJECTED",
            failureMessage: e instanceof Error ? e.message.slice(0, 300) : null,
          },
        });
      }
      await releaseReservationIfAny(tx, txRow.id);
    });
    await recordFinEvent({
      type: FIN_EVENT_TYPES.PAYMENT_FAILED,
      orderId,
      txId: providerTxId,
      detail: { phase: "checkout_create", error: e instanceof Error ? e.message : "unknown" },
    });
    throw e;
  }
}

async function releaseReservationIfAny(tx: Tx, txId: string): Promise<void> {
  const row = await tx.paymentTransaction.findUnique({ where: { id: txId }, select: { walletReservationId: true } });
  if (row?.walletReservationId) {
    await releaseReservation(tx, { reservationId: row.walletReservationId, reason: "checkout failed" }).catch(() => undefined);
  }
}

// ---- settlement -----------------------------------------------------------------

export type SettleResult =
  | { status: "settled"; txId: string; orderId: string }
  | { status: "already_settled"; txId: string }
  | { status: "needs_reconciliation"; txId: string; reason: string }
  | { status: "amount_mismatch"; txId: string }
  | { status: "not_found" };

/**
 * IDEMPOTENT settlement from a verified webhook or an authoritative sync.
 * Money state transitions happen in ONE transaction; provisioning runs after
 * commit so a handler crash can never roll back a real payment.
 */
export async function settleTransaction(
  txId: string,
  normalized: { providerPaymentRef?: string; paidAmountMinor?: bigint; currency?: string; source: string }
): Promise<SettleResult> {
  const txRow = await db.paymentTransaction.findUnique({ where: { id: txId } });
  if (!txRow) return { status: "not_found" };
  if (txRow.status === "SUCCEEDED") return { status: "already_settled", txId };

  // Ambiguous resurrection (provider succeeded a CANCELLED/EXPIRED/FAILED tx
  // — e.g. a stale session paid in another tab): NEVER silently settle.
  if (!["PENDING", "PROCESSING"].includes(txRow.status)) {
    await recordFinEvent({
      type: FIN_EVENT_TYPES.RECON_DIFFERENCE,
      userId: txRow.userId,
      orderId: txRow.orderId,
      txId,
      detail: { reason: `terminal ${txRow.status} tx got ${normalized.source} success`, providerPaymentRef: normalized.providerPaymentRef },
    });
    return { status: "needs_reconciliation", txId, reason: `terminal ${txRow.status}` };
  }

  // A CANCELLED order must never absorb a late payment silently either —
  // the money exists but the intent was withdrawn; reconciliation decides.
  const targetOrder = await db.order.findUnique({ where: { id: txRow.orderId }, select: { status: true } });
  if (targetOrder && !["PENDING_PAYMENT", "DRAFT"].includes(targetOrder.status)) {
    await recordFinEvent({
      type: FIN_EVENT_TYPES.RECON_DIFFERENCE,
      userId: txRow.userId,
      orderId: txRow.orderId,
      txId,
      detail: { reason: `payment arrived for ${targetOrder.status} order`, source: normalized.source },
    });
    return { status: "needs_reconciliation", txId, reason: `order ${targetOrder.status}` };
  }

  // Currency proof: a settlement in a different currency than the checkout
  // request is a provider-side anomaly — never absorb it silently.
  if (normalized.currency !== undefined && normalized.currency.toUpperCase() !== txRow.currency.toUpperCase()) {
    await recordFinEvent({
      type: FIN_EVENT_TYPES.RECON_DIFFERENCE,
      userId: txRow.userId,
      orderId: txRow.orderId,
      txId,
      detail: { reason: "currency mismatch", expected: txRow.currency, received: normalized.currency, source: normalized.source },
    });
    return { status: "needs_reconciliation", txId, reason: "currency mismatch" };
  }

  // Amount proof: the provider must confirm what we asked for.
  if (normalized.paidAmountMinor !== undefined && normalized.paidAmountMinor !== txRow.amountMinor) {
    await recordFinEvent({
      type: FIN_EVENT_TYPES.RECON_DIFFERENCE,
      userId: txRow.userId,
      orderId: txRow.orderId,
      txId,
      detail: { reason: "amount mismatch", expected: txRow.amountMinor.toString(), received: normalized.paidAmountMinor.toString(), source: normalized.source },
    });
    return { status: "amount_mismatch", txId };
  }
  const confirmedAmount = normalized.paidAmountMinor ?? txRow.amountMinor;

  await db.$transaction(async (tx) => {
    const fresh = await tx.paymentTransaction.findUnique({ where: { id: txId } });
    if (!fresh || fresh.status === "SUCCEEDED") return; // concurrent settle won — idempotent
    if (!["PENDING", "PROCESSING"].includes(fresh.status)) return;
    assertTransition("payment", fresh.status, "SUCCEEDED");
    await tx.paymentTransaction.update({
      where: { id: txId },
      data: {
        status: "SUCCEEDED",
        paidMinor: confirmedAmount,
        providerPaymentRef: normalized.providerPaymentRef ?? fresh.providerPaymentRef,
        completedAt: new Date(),
        lastSyncAt: new Date(),
      },
    });
    await applyPaymentToOrder(tx, { orderId: txRow.orderId, amountMinor: confirmedAmount, paymentTxnId: txId });

    // Invoice settlement (ensure → finalize-on-first-payment → apply).
    const invoiceId = await ensureInvoiceForOrder(tx, txRow.orderId);
    await applyInvoicePaymentTx(tx, { invoiceId, amountMinor: confirmedAmount, paymentTxnId: txId });

    // Split payments: capture the reserved wallet portion now — and apply
    // the captured amount to the order + invoice. The capture gets its OWN
    // WALLET transaction row so that Σ(settled tx) == order.paidMinor stays
    // an exact invariant for reconciliation.
    if (fresh.walletReservationId) {
      const reservation = await tx.walletReservation.findUnique({
        where: { id: fresh.walletReservationId },
        select: { id: true, amountMinor: true, status: true },
      });
      if (reservation && reservation.status === "RESERVED") {
        await captureReservation(tx, { reservationId: reservation.id, description: "Split payment capture" });
        const walletTx = await tx.paymentTransaction.create({
          data: {
            userId: txRow.userId,
            orderId: txRow.orderId,
            method: "WALLET",
            provider: "wallet",
            status: "SUCCEEDED",
            currency: txRow.currency,
            amountMinor: reservation.amountMinor,
            paidMinor: reservation.amountMinor,
            completedAt: new Date(),
          },
          select: { id: true },
        });
        await applyPaymentToOrder(tx, { orderId: txRow.orderId, amountMinor: reservation.amountMinor, paymentTxnId: walletTx.id });
        const invoiceId2 = await ensureInvoiceForOrder(tx, txRow.orderId);
        await applyInvoicePaymentTx(tx, { invoiceId: invoiceId2, amountMinor: reservation.amountMinor, paymentTxnId: walletTx.id });
        await recordFinEvent({
          type: FIN_EVENT_TYPES.WALLET_CAPTURE,
          userId: txRow.userId,
          orderId: txRow.orderId,
          txId: walletTx.id,
          detail: { reservationId: reservation.id, amountMinor: reservation.amountMinor.toString() },
        });
      }
    }
    await recordFinEvent({
      type: FIN_EVENT_TYPES.PAYMENT_SETTLED,
      userId: txRow.userId,
      orderId: txRow.orderId,
      txId,
      detail: { amountMinor: confirmedAmount.toString(), provider: fresh.provider, source: normalized.source },
    });
  });

  await finalizeAfterSettlement(txId);
  const updated = await db.paymentTransaction.findUnique({ where: { id: txId }, select: { orderId: true } });
  return { status: "settled", txId, orderId: updated?.orderId ?? txRow.orderId };
}

/** Post-commit fulfillment: provisioning + completion marking. */
export async function finalizeAfterSettlement(txId: string): Promise<void> {
  const txRow = await db.paymentTransaction.findUnique({ where: { id: txId }, select: { orderId: true } });
  if (!txRow) return;
  const order = await db.order.findUnique({ where: { id: txRow.orderId }, select: { paidMinor: true, totalMinor: true, status: true, currency: true } });
  if (!order) return;
  if (order.paidMinor >= order.totalMinor) {
    // Growth attribution finalize — analytics-only, fail-safe (a failed write
    // stays a PENDING claim the reclaim sweeper finalizes later). Conversion
    // fires exactly when the order is FULLY paid — a return from the payment
    // page or a partial settlement never counts (spec §6/§15).
    await safeFinalizeGrowthAttribution({
      orderType: "finance_order",
      orderId: txRow.orderId,
      valueMinor: order.totalMinor,
      currency: order.currency,
    });
    if (order.status === "PAID") {
      await setFulfillment(txRow.orderId, "IN_PROGRESS");
      await runOrderProvisioning(txRow.orderId);
    }
  }
}

/** Deterministic failure from a verified webhook or sync (spec §6). */
export async function failTransaction(
  txId: string,
  input: { code: string; message?: string; source: string; releaseHold?: boolean }
): Promise<{ status: "failed" | "already_terminal" | "not_found" | "kept" }> {
  const txRow = await db.paymentTransaction.findUnique({ where: { id: txId } });
  if (!txRow) return { status: "not_found" };
  if (!["PENDING", "PROCESSING"].includes(txRow.status)) return { status: "already_terminal" };
  await db.$transaction(async (tx) => {
    const fresh = await tx.paymentTransaction.findUnique({ where: { id: txId } });
    if (!fresh || !["PENDING", "PROCESSING"].includes(fresh.status)) return;
    assertTransition("payment", fresh.status, "FAILED");
    await tx.paymentTransaction.update({
      where: { id: txId },
      data: {
        status: "FAILED",
        failureCode: input.code,
        failureMessage: input.message?.slice(0, 300),
        lastSyncAt: new Date(),
      },
    });
    if (input.releaseHold !== false) await releaseReservationIfAny(tx, txId);
  });
  await recordFinEvent({
    type: FIN_EVENT_TYPES.PAYMENT_FAILED,
    userId: txRow.userId,
    orderId: txRow.orderId,
    txId,
    detail: { code: input.code, message: input.message, source: input.source },
  });
  return { status: "failed" };
}

// ---- provider sync (FinanceJob PAYMENT_SYNC body) --------------------------------

/**
 * Pull authoritative status from the provider for a transaction whose state
 * is undecided (timeout, missed webhook, out-of-order events). Decides ONLY
 * on provider truth — never re-sends or retries the payment itself.
 */
export async function syncTransaction(txId: string): Promise<{ action: "settled" | "failed" | "noop" }> {
  const txRow = await db.paymentTransaction.findUnique({ where: { id: txId } });
  if (!txRow || !["PENDING", "PROCESSING"].includes(txRow.status)) return { action: "noop" };
  if (!txRow.providerRef || txRow.provider === "wallet") return { action: "noop" };

  const resolution = txRow.provider === "mock" ? resolveMockProvider() : await resolveProvider(txRow.provider);
  const normalized = await resolution.adapter.retrievePayment(txRow.providerRef);
  await db.paymentTransaction.update({
    where: { id: txId },
    data: {
      lastSyncAt: new Date(),
      ...(normalized.status === "processing" && txRow.status === "PENDING" ? { status: "PROCESSING" } : {}),
    },
  });
  await recordFinEvent({
    type: FIN_EVENT_TYPES.PAYMENT_SYNCED,
    userId: txRow.userId,
    orderId: txRow.orderId,
    txId,
    detail: { providerStatus: normalized.status, source: "sync" },
  });
  if (normalized.status === "succeeded") {
    await settleTransaction(txId, {
      providerPaymentRef: normalized.providerPaymentRef,
      paidAmountMinor: normalized.paidAmountMinor,
      currency: normalized.currency,
      source: "sync",
    });
    return { action: "settled" };
  }
  if (normalized.status === "failed") {
    await failTransaction(txId, { code: "PROVIDER_FAILED", message: "provider sync reported failure", source: "sync" });
    return { action: "failed" };
  }
  if (normalized.status === "cancelled") {
    await db.$transaction(async (tx) => {
      const fresh = await tx.paymentTransaction.findUnique({ where: { id: txId } });
      if (!fresh || !["PENDING", "PROCESSING"].includes(fresh.status)) return;
      assertTransition("payment", fresh.status, "CANCELLED");
      await tx.paymentTransaction.update({ where: { id: txId }, data: { status: "CANCELLED", lastSyncAt: new Date() } });
      await releaseReservationIfAny(tx, txId);
    });
    return { action: "failed" };
  }
  return { action: "noop" };
}

// ---- refunds (spec §11) ------------------------------------------------------------

export type RefundInput = {
  txId: string;
  amountMinor?: bigint; // undefined = full remaining
  destination: "ORIGINAL_METHOD" | "WALLET";
  reason?: string;
};

/**
 * Serialize refund initiation per payment transaction (same advisory-lock
 * idiom as the wallet): two concurrent admin refunds must not both pass the
 * aggregate bound check.
 */
async function withRefundLock<T>(txId: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
  return db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`refund:${txId}`}))`;
    return fn(tx);
  });
}

/** Bound check INSIDE the lock: amount ≤ paid − (PENDING + SUCCEEDED refunds). */
async function refundableAmount(
  tx: Tx,
  txRow: { id: string; paidMinor: bigint },
  requested: bigint | undefined
): Promise<bigint> {
  const existing = await tx.refundRecord.aggregate({
    where: { txId: txRow.id, status: { in: ["PENDING", "SUCCEEDED"] } },
    _sum: { amountMinor: true },
  });
  const alreadyOut = existing._sum.amountMinor ?? 0n;
  const amount = requested ?? txRow.paidMinor - alreadyOut;
  if (amount <= 0n) throw finErr.invalid("AMOUNT");
  assertRefundAllowed(txRow.paidMinor, alreadyOut, amount);
  return amount;
}

/**
 * Admin refund initiation. Wallet destination is INSTANT (internal credit);
 * original-method refunds go to the provider and settle via webhook/sync.
 *
 * Safety contract (audit hardening):
 *  - Refunds can never exceed the paid amount — the aggregate bound
 *    (PENDING + SUCCEEDED) is re-checked INSIDE the per-tx advisory lock.
 *  - INTENT RECORD FIRST: an ORIGINAL_METHOD refund creates its PENDING
 *    RefundRecord BEFORE the provider network call, so a crash after the
 *    provider accepted the refund still leaves an auditable row (and the
 *    bound correctly counts the money that may already be on its way back).
 *    The provider idempotency key is derived from the record id — retries of
 *    the SAME record are deduplicated provider-side.
 */
export async function initiateRefund(
  actor: { id: string; role: string },
  input: RefundInput
): Promise<{ refundId: string; status: string }> {
  if (actor.role !== "ADMIN") throw finErr.forbidden();
  const txRow = await db.paymentTransaction.findUnique({ where: { id: input.txId } });
  if (!txRow) throw finErr.notFound("TXN");
  if (txRow.status !== "SUCCEEDED") throw finErr.conflict("TXN_NOT_SETTLED");

  if (input.destination === "WALLET") {
    const refundId = await withRefundLock(input.txId, async (tx) => {
      const amount = await refundableAmount(tx, txRow, input.amountMinor);
      const record = await tx.refundRecord.create({
        data: {
          txId: input.txId,
          userId: txRow.userId,
          orderId: txRow.orderId,
          amountMinor: amount,
          currency: txRow.currency,
          destination: "WALLET",
          status: "SUCCEEDED",
          reason: input.reason?.slice(0, 500),
        },
        select: { id: true },
      });
      const credit = await creditRefundToWallet(tx, {
        userId: txRow.userId,
        currency: txRow.currency,
        amountMinor: amount,
        refundId: record.id,
        actorId: actor.id,
        description: input.reason?.slice(0, 200) ?? "Refund to wallet",
      });
      await tx.refundRecord.update({
        where: { id: record.id },
        data: { walletJournalEntryId: credit.entryId },
      });
      await applyRefundToOrder(tx, { orderId: txRow.orderId, amountMinor: amount });
      return record.id;
    });
    await recordFinEvent({
      type: FIN_EVENT_TYPES.REFUND_SETTLED,
      userId: txRow.userId,
      orderId: txRow.orderId,
      txId: input.txId,
      actorId: actor.id,
      actorRole: "ADMIN",
      detail: { refundId, destination: "WALLET", reason: input.reason },
    });
    await notifyOrderRefundApplied(txRow.orderId);
    return { refundId, status: "SUCCEEDED" };
  }

  // Original method — provider path (adapter capability-gated).
  if (!txRow.providerPaymentRef) throw finErr.providerFailed("no provider payment reference");
  const resolution = txRow.provider === "mock" ? resolveMockProvider() : await resolveProvider(txRow.provider);
  if (!resolution.adapter.capabilities.refund) throw finErr.providerFailed("provider does not support refunds");

  // 1. PENDING intent row (bound-checked under the lock) BEFORE any network I/O.
  const intent = await withRefundLock(input.txId, async (tx) => {
    const amount = await refundableAmount(tx, txRow, input.amountMinor);
    const record = await tx.refundRecord.create({
      data: {
        txId: input.txId,
        userId: txRow.userId,
        orderId: txRow.orderId,
        amountMinor: amount,
        currency: txRow.currency,
        destination: "ORIGINAL_METHOD",
        status: "PENDING",
        reason: input.reason?.slice(0, 500),
      },
      select: { id: true, amountMinor: true },
    });
    return { id: record.id, amount: record.amountMinor };
  });

  // 2. Provider call — idempotency key is STABLE per refund record, so a
  //    retry of the same record can never double-refund provider-side.
  let normalized: NormalizedRefund;
  try {
    normalized = await resolution.adapter.refundPayment({
      providerPaymentRef: txRow.providerPaymentRef,
      amountMinor: intent.amount === txRow.paidMinor ? undefined : intent.amount,
      currency: txRow.currency,
      reason: input.reason,
      idempotencyKey: `ref_${intent.id}`,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message.slice(0, 300) : "refund rejected";
    // Deterministic provider rejections release the bound; the RECON event
    // flags the ambiguity window (a timeout MAY still have succeeded).
    await db.refundRecord.update({
      where: { id: intent.id },
      data: { status: "FAILED", reason: input.reason?.slice(0, 500) },
    }).catch(() => undefined);
    await recordFinEvent({
      type: FIN_EVENT_TYPES.RECON_DIFFERENCE,
      userId: txRow.userId,
      orderId: txRow.orderId,
      txId: input.txId,
      actorId: actor.id,
      actorRole: "ADMIN",
      detail: { refundId: intent.id, reason: "refund provider call failed — verify provider side", error: message },
    }).catch(() => undefined);
    throw finErr.providerFailed(message);
  }

  // 3. Settle the intent row from the provider truth.
  const nextStatus = normalized.status === "succeeded" ? "SUCCEEDED" : normalized.status === "failed" ? "FAILED" : "PENDING";
  await db.$transaction(async (tx) => {
    await tx.refundRecord.update({
      where: { id: intent.id },
      data: {
        status: nextStatus,
        providerRefundRef: normalized.providerRefundRef,
        feeMinor: normalized.feeMinor ?? 0n,
      },
    });
    if (nextStatus === "SUCCEEDED") {
      await applyRefundToOrder(tx, { orderId: txRow.orderId, amountMinor: intent.amount });
    }
  });
  await recordFinEvent({
    type: FIN_EVENT_TYPES.REFUND_CREATED,
    userId: txRow.userId,
    orderId: txRow.orderId,
    txId: input.txId,
    actorId: actor.id,
    actorRole: "ADMIN",
    detail: {
      refundId: intent.id,
      providerRefundRef: normalized.providerRefundRef,
      amountMinor: intent.amount.toString(),
      status: nextStatus,
      destination: "ORIGINAL_METHOD",
    },
  });
  if (nextStatus === "SUCCEEDED") await notifyOrderRefundApplied(txRow.orderId);
  return { refundId: intent.id, status: nextStatus };
}

/** Refund settlement from webhook/sync — applies to the order once. */
export async function settleRefund(
  refundId: string,
  status: "succeeded" | "failed" | "pending" | "canceled"
): Promise<{ applied: boolean }> {
  const record = await db.refundRecord.findUnique({ where: { id: refundId } });
  if (!record) return { applied: false };
  if (["SUCCEEDED", "FAILED", "CANCELED"].includes(record.status)) return { applied: false };
  if (status === "pending") return { applied: false };
  const next = status === "succeeded" ? "SUCCEEDED" : status === "failed" ? "FAILED" : "CANCELED";
  await db.$transaction(async (tx) => {
    await tx.refundRecord.update({ where: { id: refundId }, data: { status: next } });
    if (next === "SUCCEEDED" && record.orderId) {
      await applyRefundToOrder(tx, { orderId: record.orderId, amountMinor: record.amountMinor });
    }
  });
  await recordFinEvent({
    type: FIN_EVENT_TYPES.REFUND_SETTLED,
    txId: record.txId,
    orderId: record.orderId ?? undefined,
    userId: record.userId,
    detail: { refundId, status: next, amountMinor: record.amountMinor.toString() },
  });
  if (next === "SUCCEEDED" && record.orderId) await notifyOrderRefundApplied(record.orderId);
  return { applied: true };
}

/**
 * Post-commit refund hook: when a refund has consumed the ENTIRE paid amount
 * the growth conversion is reverted (fail-safe, analytics-only). Partial
 * refunds intentionally keep the conversion — net revenue reads Finance's
 * refundedMinor (docs/GROWTH-FINANCE-INTEGRATION.md).
 */
async function notifyOrderRefundApplied(orderId: string): Promise<void> {
  try {
    const order = await db.order.findUnique({
      where: { id: orderId },
      select: { paidMinor: true, refundedMinor: true },
    });
    if (!order) return;
    await safeRevertGrowthAttributionIfFullyRefunded({
      orderType: "finance_order",
      orderId,
      paidMinor: order.paidMinor,
      refundedMinor: order.refundedMinor,
    });
  } catch (e) {
    console.warn(`[growth] refund hook failed (order ${orderId}):`, e instanceof Error ? e.message : e);
  }
}

/** Webhook-driven refund correlation: find by provider refund reference. */
export async function findRefundByProviderRef(ref: string | undefined): Promise<string | null> {
  if (!ref) return null;
  const record = await db.refundRecord.findFirst({ where: { providerRefundRef: ref }, select: { id: true } });
  return record?.id ?? null;
}

// ---- webhook dispatch ---------------------------------------------------------------

/**
 * Process a VERIFIED normalized webhook event (dedupe happened upstream).
 * Returns the handling decision; errors propagate for retry/DLQ handling.
 */
export async function dispatchWebhookEvent(event: NormalizedWebhookEvent): Promise<{ handled: string; txId?: string }> {
  switch (event.outcome) {
    case "payment_succeeded": {
      const txId = await resolveTxIdForEvent(event);
      if (!txId) return { handled: "unmatched" };
      const result = await settleTransaction(txId, {
        providerPaymentRef: event.providerPaymentRef,
        paidAmountMinor: event.amountMinor,
        currency: event.currency,
        source: `webhook:${event.type}`,
      });
      return { handled: result.status, txId };
    }
    case "payment_failed": {
      const txId = await resolveTxIdForEvent(event);
      if (!txId) return { handled: "unmatched" };
      await failTransaction(txId, { code: "PROVIDER_FAILED", message: `webhook ${event.type}`, source: `webhook:${event.type}` });
      return { handled: "failed", txId };
    }
    case "refund_updated": {
      const refundId = await findRefundByProviderRef(event.providerPaymentRef);
      if (!refundId) return { handled: "unmatched" };
      const status = event.type.includes("failed") ? "failed" : "succeeded";
      await settleRefund(refundId, status);
      return { handled: "refund" };
    }
    default:
      return { handled: "informational" };
  }
}

/** Resolve the internal tx for an event: metadata txId → providerRef → payment ref. */
async function resolveTxIdForEvent(event: NormalizedWebhookEvent): Promise<string | null> {
  if (event.txId) {
    const row = await db.paymentTransaction.findUnique({ where: { id: event.txId }, select: { id: true } });
    if (row) return row.id;
  }
  if (event.providerRef) {
    const row = await db.paymentTransaction.findFirst({ where: { providerRef: event.providerRef }, select: { id: true } });
    if (row) return row.id;
  }
  if (event.providerPaymentRef) {
    const row = await db.paymentTransaction.findFirst({ where: { providerPaymentRef: event.providerPaymentRef }, select: { id: true } });
    if (row) return row.id;
  }
  return null;
}
