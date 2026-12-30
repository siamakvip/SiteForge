import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { ok, errorResponse, bad } from "@/lib/api";
import { withWalletLock, adminAdjust, creditGift } from "@/modules/finance/wallet";
import { moneyFromJson } from "@/modules/finance/currency";
import { normalizeCurrency } from "@/modules/finance/currency";
import { db } from "@/lib/db";

/**
 * POST /api/admin/finance/wallet — audited admin wallet mutations.
 * Body: { action:"adjust"|"gift", userId, currency, amountMinor(string), reason }
 * Negative adjust amounts debit MANUAL credit and REFUSE to overdraw.
 */
export async function POST(req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body.userId !== "string" || typeof body.currency !== "string") {
    return bad("userId + currency required", 400, "FIN_WALLET_INVALID");
  }
  const userId: string = body.userId;
  const currencyRaw: string = body.currency;
  const action = body.action === "gift" ? "gift" : "adjust";
  try {
    const amountMinor = moneyFromJson(body.amountMinor, "amountMinor");
    const currency = normalizeCurrency(currencyRaw);
    const reason = typeof body.reason === "string" ? body.reason : "";
    if (!reason.trim()) return bad("reason required (audit trail)", 400, "FIN_ADJUST_REASON_REQUIRED");

    const targetUser = await db.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!targetUser) return bad("user not found", 404, "FIN_USER_NOT_FOUND");

    const result = await withWalletLock(userId, currency, async (tx) => {
      if (action === "gift") {
        return creditGift(tx, {
          userId,
          currency,
          amountMinor,
          actorId: guard.user.id,
          description: reason,
        });
      }
      return adminAdjust(tx, {
        userId,
        currency,
        amountMinor,
        reason,
        actorId: guard.user.id,
      });
    });
    return ok({ entryId: result.entryId, action });
  } catch (e) {
    return errorResponse(e);
  }
}
