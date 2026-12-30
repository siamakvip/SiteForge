// Wallet & Credit Ledger (spec §7) — a REAL double-entry ledger.
//
// Hard rules (all test-locked):
//  1. Every journal entry balances exactly: Σdebit = Σcredit, ONE currency.
//  2. Journal rows are IMMUTABLE — corrections are REVERSAL entries that
//     reference `reversalOfId`; nothing is ever edited or deleted.
//  3. All mutations take a per-(user,currency) PG advisory lock inside the
//     caller's transaction — concurrent payments cannot double-spend.
//  4. Balances are ALWAYS derived from JournalLine sums (never cached floats).
//  5. Reservations move funds AVAILABLE→HELD atomically; Σ(RESERVED
//     reservations) must equal the HELD account balance (reconciliation).
//
// Account chart (per currency):
//   WALLET:{userId}:{CUR}:{CASH|PROMO|REFUND|MANUAL} — liability, available
//   WALLET:{userId}:{CUR}:HELD                       — liability, reserved
//   PLATFORM:CASH:{CUR}                              — asset (topups in)
//   PLATFORM:REVENUE:{CUR}                           — revenue (payments)
//   PLATFORM:REFUNDS:{CUR}                           — expense (refund out)
//   PLATFORM:ADJUSTMENTS:{CUR}                       — adjustment control

import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import {
  allocateWalletSpend,
  type WalletSpendKind,
  moneyFromJson,
  moneyToJson,
} from "./currency";
import { finErr } from "./errors";

type Tx = Prisma.TransactionClient;
type AccountTypeCode = "LIABILITY" | "ASSET" | "REVENUE" | "EXPENSE" | "ADJUSTMENT";

const KIND_ACCOUNTS: WalletSpendKind[] = ["CASH", "PROMO", "REFUND", "MANUAL"];

export function walletAccountCode(userId: string, currency: string, kind: WalletSpendKind | "HELD"): string {
  return `WALLET:${userId}:${currency.toUpperCase()}:${kind}`;
}

export function platformAccountCode(slot: "CASH" | "REVENUE" | "REFUNDS" | "ADJUSTMENTS", currency: string): string {
  return `PLATFORM:${slot}:${currency.toUpperCase()}`;
}

async function ensureAccount(
  tx: Tx,
  code: string,
  type: AccountTypeCode,
  currency: string,
  title?: string
) {
  const existing = await tx.ledgerAccount.findUnique({ where: { code }, select: { id: true } });
  if (existing) return existing.id;
  const created = await tx.ledgerAccount.create({
    data: { code, type, currency: currency.toUpperCase(), title },
    select: { id: true },
  });
  return created.id;
}

export type JournalLineSpec = {
  accountCode: string;
  accountType: AccountTypeCode;
  debitMinor?: bigint;
  creditMinor?: bigint;
  title?: string;
};

export type PostJournalInput = {
  kind:
    | "TOPUP"
    | "PAYMENT"
    | "REFUND_CREDIT"
    | "GIFT"
    | "ADMIN_ADJUSTMENT"
    | "RESERVE"
    | "RELEASE"
    | "REFUND_OUT"
    | "REVERSAL";
  currency: string;
  referenceType?: string;
  referenceId?: string;
  actorId?: string;
  description?: string;
  lines: JournalLineSpec[];
};

/**
 * Post one immutable, balanced journal entry inside the caller's transaction.
 * Validates: positive amounts, Σdebit = Σcredit, single currency, no empty
 * lines. This is the ONLY way journal rows are ever written.
 */
export async function postJournal(tx: Tx, input: PostJournalInput) {
  const currency = input.currency.toUpperCase();
  let debitTotal = 0n;
  let creditTotal = 0n;
  const specs = input.lines.filter((l) => (l.debitMinor ?? 0n) !== 0n || (l.creditMinor ?? 0n) !== 0n);
  if (specs.length === 0) throw new Error("FIN_JOURNAL_EMPTY");
  for (const l of specs) {
    const d = l.debitMinor ?? 0n;
    const c = l.creditMinor ?? 0n;
    if (d < 0n || c < 0n) throw new Error("FIN_JOURNAL_NEGATIVE");
    if (d > 0n && c > 0n) throw new Error("FIN_JOURNAL_LINE_BOTH_SIDES");
    debitTotal += d;
    creditTotal += c;
  }
  if (debitTotal !== creditTotal) throw new Error("FIN_JOURNAL_UNBALANCED");
  if (debitTotal === 0n) throw new Error("FIN_JOURNAL_ZERO");

  const lineData: Array<Omit<Prisma.JournalLineCreateManyInput, "entryId">> = [];
  for (const l of specs) {
    const accountId = await ensureAccount(tx, l.accountCode, l.accountType, currency, l.title);
    lineData.push({
      accountId,
      debitMinor: l.debitMinor ?? 0n,
      creditMinor: l.creditMinor ?? 0n,
      currency,
    });
  }

  const entry = await tx.journalEntry.create({
    data: {
      kind: input.kind,
      currency,
      referenceType: input.referenceType,
      referenceId: input.referenceId,
      actorId: input.actorId,
      description: input.description,
      lines: { create: lineData },
    },
    include: { lines: { select: { id: true, accountId: true, debitMinor: true, creditMinor: true } } },
  });
  return entry;
}

/** Balance of one account = Σcredit − Σdebit (liability convention). */
export async function accountBalance(tx: Tx, accountCode: string): Promise<bigint> {
  const acc = await tx.ledgerAccount.findUnique({ where: { code: accountCode }, select: { id: true } });
  if (!acc) return 0n;
  const agg = await tx.journalLine.aggregate({
    where: { accountId: acc.id },
    _sum: { creditMinor: true, debitMinor: true },
  });
  return (agg._sum.creditMinor ?? 0n) - (agg._sum.debitMinor ?? 0n);
}

export type WalletBalances = Record<WalletSpendKind, bigint> & { HELD: bigint };

/** Per-kind wallet balances (AVAILABLE kinds + HELD) for user+currency. */
export async function walletBalances(tx: Tx, userId: string, currency: string): Promise<WalletBalances> {
  const codes = [...KIND_ACCOUNTS.map((k) => walletAccountCode(userId, currency, k)), walletAccountCode(userId, currency, "HELD")];
  const accounts = await tx.ledgerAccount.findMany({
    where: { code: { in: codes } },
    select: { id: true, code: true },
  });
  const sums = await tx.journalLine.groupBy({
    by: ["accountId"],
    where: { accountId: { in: accounts.map((a) => a.id) } },
    _sum: { creditMinor: true, debitMinor: true },
  });
  const byAccount = new Map(accounts.map((a) => [a.id, a.code]));
  const balanceByCode = new Map<string, bigint>();
  for (const s of sums) {
    const code = byAccount.get(s.accountId);
    if (!code) continue;
    balanceByCode.set(code, (s._sum.creditMinor ?? 0n) - (s._sum.debitMinor ?? 0n));
  }
  const out = { CASH: 0n, PROMO: 0n, REFUND: 0n, MANUAL: 0n, HELD: 0n } as WalletBalances;
  for (const k of KIND_ACCOUNTS) out[k] = balanceByCode.get(walletAccountCode(userId, currency, k)) ?? 0n;
  out.HELD = balanceByCode.get(walletAccountCode(userId, currency, "HELD")) ?? 0n;
  return out;
}

/**
 * Advisory-lock wrapper: serializes every wallet mutation for (user,currency)
 * across ALL server instances. The callback runs inside a Prisma interactive
 * transaction.
 */
export async function withWalletLock<T>(
  userId: string,
  currency: string,
  fn: (tx: Tx) => Promise<T>
): Promise<T> {
  const key = `wallet:${userId}:${currency.toUpperCase()}`;
  return db.$transaction(async (tx) => {
    // $executeRaw (not $queryRaw): pg_advisory_xact_lock returns VOID, which
    // the driver adapter cannot deserialize for queries.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${key}))`;
    return fn(tx);
  });
}

// ---- Operations -------------------------------------------------------------

export type TopupResult = { entryId: string; balanceMinor: bigint };

/** Credit the wallet after a VERIFIED top-up payment (spec §7 Top-up). */
export async function creditTopup(
  tx: Tx,
  input: { userId: string; currency: string; amountMinor: bigint; paymentId?: string; actorId?: string; description?: string }
): Promise<TopupResult> {
  const cur = input.currency.toUpperCase();
  const code = walletAccountCode(input.userId, cur, "CASH");
  const entry = await postJournal(tx, {
    kind: "TOPUP",
    currency: cur,
    referenceType: input.paymentId ? "payment" : "admin",
    referenceId: input.paymentId,
    actorId: input.actorId,
    description: input.description ?? "Wallet top-up",
    lines: [
      { accountCode: platformAccountCode("CASH", cur), accountType: "ASSET", debitMinor: input.amountMinor },
      { accountCode: code, accountType: "LIABILITY", creditMinor: input.amountMinor, title: "Wallet cash" },
    ],
  });
  return { entryId: entry.id, balanceMinor: await accountBalance(tx, code) };
}

/** Gift/promotional credit — spendable, NEVER withdrawable (spec §7). */
export async function creditGift(
  tx: Tx,
  input: { userId: string; currency: string; amountMinor: bigint; actorId?: string; description?: string }
) {
  const cur = input.currency.toUpperCase();
  const entry = await postJournal(tx, {
    kind: "GIFT",
    currency: cur,
    referenceType: "admin",
    actorId: input.actorId,
    description: input.description ?? "Promotional credit",
    lines: [
      { accountCode: platformAccountCode("ADJUSTMENTS", cur), accountType: "ADJUSTMENT", debitMinor: input.amountMinor },
      { accountCode: walletAccountCode(input.userId, cur, "PROMO"), accountType: "LIABILITY", creditMinor: input.amountMinor, title: "Wallet promo" },
    ],
  });
  return { entryId: entry.id };
}

/** Refund → wallet as REFUND-kind credit (spec §11). */
export async function creditRefundToWallet(
  tx: Tx,
  input: { userId: string; currency: string; amountMinor: bigint; refundId?: string; actorId?: string; description?: string }
) {
  const cur = input.currency.toUpperCase();
  const entry = await postJournal(tx, {
    kind: "REFUND_CREDIT",
    currency: cur,
    referenceType: "refund",
    referenceId: input.refundId,
    actorId: input.actorId,
    description: input.description ?? "Refund to wallet",
    lines: [
      { accountCode: platformAccountCode("REFUNDS", cur), accountType: "EXPENSE", debitMinor: input.amountMinor },
      { accountCode: walletAccountCode(input.userId, cur, "REFUND"), accountType: "LIABILITY", creditMinor: input.amountMinor, title: "Wallet refund credit" },
    ],
  });
  return { entryId: entry.id };
}

/**
 * Admin adjustment with mandatory reason + actor (spec §7/§14). Positive
 * credits MANUAL; negative debits MANUAL and REFUSES to overdraw. Everything
 * is journaled — no direct balance writes exist.
 */
export async function adminAdjust(
  tx: Tx,
  input: {
    userId: string;
    currency: string;
    amountMinor: bigint; // may be negative
    reason: string;
    actorId: string;
  }
) {
  if (!input.reason.trim()) throw new Error("FIN_ADJUST_REASON_REQUIRED");
  const cur = input.currency.toUpperCase();
  const code = walletAccountCode(input.userId, cur, "MANUAL");
  if (input.amountMinor === 0n) throw new Error("FIN_AMOUNT_ZERO");
  if (input.amountMinor > 0n) {
    const entry = await postJournal(tx, {
      kind: "ADMIN_ADJUSTMENT",
      currency: cur,
      referenceType: "admin",
      actorId: input.actorId,
      description: input.reason,
      lines: [
        { accountCode: platformAccountCode("ADJUSTMENTS", cur), accountType: "ADJUSTMENT", debitMinor: input.amountMinor },
        { accountCode: code, accountType: "LIABILITY", creditMinor: input.amountMinor, title: "Wallet manual credit" },
      ],
    });
    return { entryId: entry.id };
  }
  const amount = -input.amountMinor;
  const balance = await accountBalance(tx, code);
  if (balance < amount) throw finErr.insufficientFunds();
  const entry = await postJournal(tx, {
    kind: "ADMIN_ADJUSTMENT",
    currency: cur,
    referenceType: "admin",
    actorId: input.actorId,
    description: input.reason,
    lines: [
      { accountCode: code, accountType: "LIABILITY", debitMinor: amount },
      { accountCode: platformAccountCode("ADJUSTMENTS", cur), accountType: "ADJUSTMENT", creditMinor: amount },
    ],
  });
  return { entryId: entry.id };
}

// ---- Order payments ----------------------------------------------------------

export type WalletPaymentResult = {
  entryId: string;
  allocation: Partial<Record<WalletSpendKind, bigint>>;
};

/**
 * Pay an order DIRECTLY from the wallet (no reservation needed — atomic).
 * Debits the per-kind accounts following the spend order, credits revenue.
 */
export async function payFromWallet(
  tx: Tx,
  input: { userId: string; currency: string; amountMinor: bigint; orderId: string; actorId?: string }
): Promise<WalletPaymentResult> {
  if (input.amountMinor <= 0n) throw new Error("FIN_AMOUNT_ZERO");
  const cur = input.currency.toUpperCase();
  const balances = await walletBalances(tx, input.userId, cur);
  const balancesOnly: Partial<Record<WalletSpendKind, bigint>> = {
    CASH: balances.CASH,
    PROMO: balances.PROMO,
    REFUND: balances.REFUND,
    MANUAL: balances.MANUAL,
  };
  const allocation = allocateWalletSpend(balancesOnly, input.amountMinor);
  if (!allocation) throw finErr.insufficientFunds();

  const lines: JournalLineSpec[] = [];
  for (const k of ["PROMO", "REFUND", "MANUAL", "CASH"] as WalletSpendKind[]) {
    const amt = allocation[k];
    if (!amt || amt === 0n) continue;
    lines.push({ accountCode: walletAccountCode(input.userId, cur, k), accountType: "LIABILITY", debitMinor: amt });
  }
  lines.push({ accountCode: platformAccountCode("REVENUE", cur), accountType: "REVENUE", creditMinor: input.amountMinor });

  const entry = await postJournal(tx, {
    kind: "PAYMENT",
    currency: cur,
    referenceType: "order",
    referenceId: input.orderId,
    actorId: input.actorId,
    description: "Wallet payment",
    lines,
  });
  return { entryId: entry.id, allocation };
}

// ---- Reservations (split payments) -------------------------------------------

export type ReservationResult = { reservationId: string; allocation: Partial<Record<WalletSpendKind, bigint>> };

/**
 * RESERVE wallet funds for an order: AVAILABLE → HELD atomically. Split
 * payments reserve the wallet portion; capture happens only when the provider
 * side confirms (spec §7 Wallet Spending / §6 Failover).
 */
export async function reserveForOrder(
  tx: Tx,
  input: { userId: string; currency: string; amountMinor: bigint; orderId: string; expiresAt?: Date }
): Promise<ReservationResult> {
  if (input.amountMinor <= 0n) throw new Error("FIN_AMOUNT_ZERO");
  const cur = input.currency.toUpperCase();
  const balances = await walletBalances(tx, input.userId, cur);
  const balancesOnly: Partial<Record<WalletSpendKind, bigint>> = {
    CASH: balances.CASH,
    PROMO: balances.PROMO,
    REFUND: balances.REFUND,
    MANUAL: balances.MANUAL,
  };
  const allocation = allocateWalletSpend(balancesOnly, input.amountMinor);
  if (!allocation) throw finErr.insufficientFunds();

  const lines: JournalLineSpec[] = [];
  for (const k of ["PROMO", "REFUND", "MANUAL", "CASH"] as WalletSpendKind[]) {
    const amt = allocation[k];
    if (!amt || amt === 0n) continue;
    lines.push({ accountCode: walletAccountCode(input.userId, cur, k), accountType: "LIABILITY", debitMinor: amt });
  }
  lines.push({ accountCode: walletAccountCode(input.userId, cur, "HELD"), accountType: "LIABILITY", creditMinor: input.amountMinor, title: "Wallet held" });

  const entry = await postJournal(tx, {
    kind: "RESERVE",
    currency: cur,
    referenceType: "order",
    referenceId: input.orderId,
    description: "Wallet reservation",
    lines,
  });

  const amountsJson: Record<string, string> = {};
  for (const [k, v] of Object.entries(allocation)) {
    if (typeof v === "bigint" && v > 0n) amountsJson[k] = moneyToJson(v);
  }

  const reservation = await tx.walletReservation.create({
    data: {
      userId: input.userId,
      orderId: input.orderId,
      currency: cur,
      amountMinor: input.amountMinor,
      amountsJson: amountsJson as never,
      expiresAt: input.expiresAt,
    },
    select: { id: true },
  });
  return { reservationId: reservation.id, allocation };
}

/**
 * CAPTURE a reservation (provider confirmed / wallet settled): HELD → REVENUE.
 * Idempotent-safe: capturing a non-RESERVED reservation throws FIN_CONFLICT.
 */
export async function captureReservation(
  tx: Tx,
  input: { reservationId: string; actorId?: string; description?: string }
): Promise<{ entryId: string }> {
  const r = await tx.walletReservation.findUnique({ where: { id: input.reservationId } });
  if (!r) throw finErr.notFound("RESERVATION");
  if (r.status !== "RESERVED") throw finErr.conflict("RESERVATION_STATUS");
  const cur = r.currency;
  const entry = await postJournal(tx, {
    kind: "PAYMENT",
    currency: cur,
    referenceType: "order",
    referenceId: r.orderId,
    actorId: input.actorId,
    description: input.description ?? "Wallet capture",
    lines: [
      { accountCode: walletAccountCode(r.userId, cur, "HELD"), accountType: "LIABILITY", debitMinor: r.amountMinor },
      { accountCode: platformAccountCode("REVENUE", cur), accountType: "REVENUE", creditMinor: r.amountMinor },
    ],
  });
  await tx.walletReservation.update({
    where: { id: r.id },
    data: { status: "CAPTURED", capturedAt: new Date() },
  });
  return { entryId: entry.id };
}

/**
 * RELEASE a reservation back to the per-kind accounts (provider failed /
 * reservation expired). Restores the EXACT allocation captured in amountsJson.
 */
export async function releaseReservation(
  tx: Tx,
  input: { reservationId: string; reason?: string }
): Promise<{ entryId: string }> {
  const r = await tx.walletReservation.findUnique({ where: { id: input.reservationId } });
  if (!r) throw finErr.notFound("RESERVATION");
  if (r.status !== "RESERVED") throw finErr.conflict("RESERVATION_STATUS");
  const cur = r.currency;
  const amounts = (r.amountsJson ?? {}) as Record<string, string>;
  const lines: JournalLineSpec[] = [
    { accountCode: walletAccountCode(r.userId, cur, "HELD"), accountType: "LIABILITY", debitMinor: r.amountMinor },
  ];
  for (const k of ["PROMO", "REFUND", "MANUAL", "CASH"] as WalletSpendKind[]) {
    const raw = amounts[k];
    if (!raw) continue;
    const amt = moneyFromJson(raw, k);
    if (amt > 0n) {
      lines.push({ accountCode: walletAccountCode(r.userId, cur, k), accountType: "LIABILITY", creditMinor: amt });
    }
  }
  const entry = await postJournal(tx, {
    kind: "RELEASE",
    currency: cur,
    referenceType: "reservation",
    referenceId: r.id,
    description: input.reason ?? "Wallet reservation released",
    lines,
  });
  await tx.walletReservation.update({
    where: { id: r.id },
    data: { status: "RELEASED", releasedAt: new Date() },
  });
  return { entryId: entry.id };
}

// ---- Reconciliation primitive (spec §12) -------------------------------------

export type WalletInvariantCheck = {
  heldLedgerMinor: bigint; // HELD account balance from the ledger
  heldReservationsMinor: bigint; // Σ RESERVED reservation rows
  consistent: boolean;
};

/** HELD account balance must equal Σ(RESERVED reservations). */
export async function walletHeldInvariant(tx: Tx, userId: string, currency: string): Promise<WalletInvariantCheck> {
  const cur = currency.toUpperCase();
  const held = await accountBalance(tx, walletAccountCode(userId, cur, "HELD"));
  const agg = await tx.walletReservation.aggregate({
    where: { userId, currency: cur, status: "RESERVED" },
    _sum: { amountMinor: true },
  });
  const reserved = agg._sum.amountMinor ?? 0n;
  return { heldLedgerMinor: held, heldReservationsMinor: reserved, consistent: held === reserved };
}

/** Ledger entry reference for other modules (payments-core reads this). */
export const WALLET_KINDS = KIND_ACCOUNTS;
