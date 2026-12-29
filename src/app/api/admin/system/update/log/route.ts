import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { getJobSnapshot } from "@/modules/admin/system-update";
import { ok } from "@/lib/api";

/** Polling endpoint: current job status + log lines (up to ~500 lines). */
export async function GET(_req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  return ok(getJobSnapshot());
}
