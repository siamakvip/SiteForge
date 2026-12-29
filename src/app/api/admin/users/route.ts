import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import {
  listUsers,
  setUserSuspended,
  setUserRole,
  setUserLimits,
  getUserDetail,
} from "@/modules/identity/user-service";
import { bad, ok } from "@/lib/api";

// Server-side source of truth: these guards live in the identity service and
// are enforced on every PATCH regardless of what the UI shows.
const GUARD_MESSAGES: Record<string, string> = {
  CANNOT_MODIFY_SELF: "You cannot suspend or change the role of your own account.",
  LAST_ACTIVE_ADMIN: "This action would leave no active admin. Promote another admin first.",
  INVALID_LIMIT: "Limits must be non-negative integers (or null to clear the override).",
};

function mapGuardError(e: unknown) {
  const code = e instanceof Error ? e.message : "";
  if (GUARD_MESSAGES[code]) return bad(GUARD_MESSAGES[code], 400, code);
  if (code === "USER_NOT_FOUND") return bad("User not found.", 404, code);
  return bad("Something went wrong. Please try again.", 500);
}

export async function GET(req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  const id = req.nextUrl.searchParams.get("id");
  if (id) {
    const detail = await getUserDetail(id);
    if (!detail) return bad("User not found.", 404);
    return ok(detail);
  }

  const q = req.nextUrl.searchParams.get("q") ?? undefined;
  return ok({ users: await listUsers(q) });
}

export async function PATCH(req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  const callerId = guard.user.id;

  const body = (await req.json().catch(() => null)) as {
    userId?: string;
    action?: string;
    sitesLimit?: number | null;
    tokenQuota?: number | null;
    supportQuota?: number | null;
    supportTokenQuota?: number | null;
  } | null;

  if (!body?.userId || !body.action) return bad("userId and action are required.");

  try {
    switch (body.action) {
      case "suspend":
        await setUserSuspended(body.userId, true, callerId);
        break;
      case "unsuspend":
        await setUserSuspended(body.userId, false, callerId);
        break;
      case "promote":
        await setUserRole(body.userId, "ADMIN", callerId);
        break;
      case "demote":
        await setUserRole(body.userId, "USER", callerId);
        break;
      case "setLimits":
        // Management essentials: per-user overrides for the free-sites count,
        // the monthly AI token (credit) allowance and the support-agent
        // budgets. null = back to plan.
        await setUserLimits(body.userId, {
          sitesLimit: body.sitesLimit,
          tokenQuota: body.tokenQuota,
          supportQuota: body.supportQuota,
          supportTokenQuota: body.supportTokenQuota,
        });
        break;
      default:
        return bad("Unknown action.");
    }
  } catch (e) {
    return mapGuardError(e);
  }

  return ok({ success: true });
}
