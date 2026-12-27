import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { getUpdateStatus, startUpdate } from "@/modules/admin/system-update";
import { bad, ok } from "@/lib/api";

export async function GET() {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  return ok(await getUpdateStatus());
}

export async function POST(_req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  const res = startUpdate();
  if (!res.started) {
    return bad("An update is already running.", 409, res.error ?? "UPDATE_IN_PROGRESS");
  }
  return ok({ success: true, job: res.job });
}
