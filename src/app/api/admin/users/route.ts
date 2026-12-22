import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { listUsers, setUserSuspended, setUserRole, getUserDetail } from "@/modules/identity/user-service";
import { bad, ok } from "@/lib/api";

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

  const body = (await req.json().catch(() => null)) as {
    userId?: string;
    action?: string;
  } | null;

  if (!body?.userId || !body.action) return bad("userId and action are required.");

  switch (body.action) {
    case "suspend":
      await setUserSuspended(body.userId, true);
      break;
    case "unsuspend":
      await setUserSuspended(body.userId, false);
      break;
    case "promote":
      await setUserRole(body.userId, "ADMIN");
      break;
    case "demote":
      await setUserRole(body.userId, "USER");
      break;
    default:
      return bad("Unknown action.");
  }

  return ok({ success: true });
}
