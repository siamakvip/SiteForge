import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { ok, errorResponse } from "@/lib/api";
import { withWalletLock, walletBalances, walletHeldInvariant } from "@/modules/finance/wallet";
import { db } from "@/lib/db";

/** GET /api/billing/v2/wallet — balances per currency + recent ledger rows. */
export async function GET(req: NextRequest) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  try {
    // Currencies the wallet actually holds accounts for.
    const accounts = await db.ledgerAccount.findMany({
      where: { code: { startsWith: `WALLET:${guard.user.id}:` } },
      select: { code: true },
    });
    const currencies = [
      ...new Set(
        accounts
          .map((a) => a.code.split(":")[2])
          .filter((c): c is string => typeof c === "string" && c.length > 0)
      ),
    ];

    const wallets = [];
    for (const currency of currencies) {
      const b = await withWalletLock(guard.user.id, currency, async (tx) => {
        const balances = await walletBalances(tx, guard.user.id, currency);
        const heldCheck = await walletHeldInvariant(tx, guard.user.id, currency);
        return { balances, heldCheck };
      });
      wallets.push({
        currency,
        available: {
          CASH: b.balances.CASH.toString(),
          PROMO: b.balances.PROMO.toString(),
          REFUND: b.balances.REFUND.toString(),
          MANUAL: b.balances.MANUAL.toString(),
        },
        held: b.balances.HELD.toString(),
        spendableMinor: (b.balances.CASH + b.balances.PROMO + b.balances.REFUND + b.balances.MANUAL).toString(),
        consistent: b.heldCheck.consistent,
      });
    }

    const url = new URL(req.url);
    const take = Math.min(Number(url.searchParams.get("ledgerTake") ?? 50) || 50, 200);
    const lines = await db.journalLine.findMany({
      where: { account: { code: { startsWith: `WALLET:${guard.user.id}:` } } },
      orderBy: { id: "desc" },
      take,
      include: { entry: { select: { kind: true, description: true, postedAt: true, referenceType: true, referenceId: true } }, account: { select: { code: true } } },
    });

    return ok({
      wallets,
      ledger: lines.map((l) => ({
        id: l.id,
        accountCode: l.account.code,
        direction: l.debitMinor > 0n ? "debit" : "credit",
        amountMinor: (l.debitMinor > 0n ? l.debitMinor : l.creditMinor).toString(),
        currency: l.currency,
        kind: l.entry.kind,
        description: l.entry.description,
        postedAt: l.entry.postedAt.toISOString(),
      })),
    });
  } catch (e) {
    return errorResponse(e);
  }
}
