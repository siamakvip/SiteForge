import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { changePassword } from "@/modules/identity/user-service";
import { bad, ok } from "@/lib/api";

export async function PATCH(req: NextRequest) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  const body = (await req.json().catch(() => null)) as {
    currentPassword?: string;
    newPassword?: string;
  } | null;

  if (
    typeof body?.currentPassword !== "string" ||
    typeof body?.newPassword !== "string" ||
    body.newPassword.length < 8
  ) {
    return bad("New password must be at least 8 characters.");
  }

  try {
    await changePassword(guard.user.id, body.currentPassword, body.newPassword);
    return ok({ success: true });
  } catch (e) {
    if (e instanceof Error && e.message === "WRONG_PASSWORD") {
      return bad("Current password is incorrect.", 400, "WRONG_PASSWORD");
    }
    if (e instanceof Error && e.message === "USER_NOT_FOUND") {
      return bad("User not found.", 404, "USER_NOT_FOUND");
    }
    return bad("Something went wrong. Please try again.", 500);
  }
}
