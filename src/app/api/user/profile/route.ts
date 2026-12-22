import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { updateProfile } from "@/modules/identity/user-service";
import { bad, ok } from "@/lib/api";

export async function PATCH(req: NextRequest) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  const body = (await req.json().catch(() => null)) as {
    name?: string;
    locale?: string;
  } | null;

  const data: { name?: string; locale?: string } = {};
  if (body?.name !== undefined) {
    if (body.name.trim().length < 2) return bad("Name must be at least 2 characters.");
    data.name = body.name.trim();
  }
  if (body?.locale !== undefined) {
    if (body.locale !== "en" && body.locale !== "fa") return bad("Unsupported locale.");
    data.locale = body.locale;
  }
  if (Object.keys(data).length === 0) return bad("Nothing to update.");

  const user = await updateProfile(guard.user.id, data);
  return ok({ user });
}
