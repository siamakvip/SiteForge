import type { NextRequest } from "next/server";
import { requireApiUser, createSession } from "@/lib/auth";
import { updateProfile, updateEmail } from "@/modules/identity/user-service";
import { bad, ok } from "@/lib/api";
import { isEmail } from "@/lib/validate";

function mapIdentityError(e: unknown) {
  const code = e instanceof Error ? e.message : "";
  if (code === "WRONG_PASSWORD") {
    return bad("Current password is incorrect.", 400, "WRONG_PASSWORD");
  }
  if (code === "EMAIL_TAKEN") {
    return bad("An account with this email already exists.", 409, "EMAIL_TAKEN");
  }
  if (code === "USER_NOT_FOUND") return bad("User not found.", 404, code);
  return bad("Something went wrong. Please try again.", 500);
}

export async function PATCH(req: NextRequest) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  const body = (await req.json().catch(() => null)) as {
    name?: string;
    locale?: string;
    email?: string;
    currentPassword?: string;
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

  // Email change: requires the current password for confirmation.
  const wantsEmailChange = body?.email !== undefined;
  if (wantsEmailChange) {
    const email = String(body!.email).trim();
    if (!isEmail(email)) {
      return bad("Please enter a valid email address.", 400, "EMAIL_INVALID");
    }
    if (typeof body!.currentPassword !== "string" || body!.currentPassword.length === 0) {
      return bad(
        "Your current password is required to change your email.",
        400,
        "PASSWORD_REQUIRED"
      );
    }
  }

  if (!wantsEmailChange && Object.keys(data).length === 0) {
    return bad("Nothing to update.");
  }

  try {
    let emailChanged = false;
    if (wantsEmailChange) {
      await updateEmail(guard.user.id, body!.email!, body!.currentPassword!);
      emailChanged = true;
    }
    const user = await updateProfile(guard.user.id, data);

    // The JWT payload embeds the email — re-issue the session cookie so the
    // current session stays valid after an email change (no forced re-login).
    if (emailChanged) await createSession(user);

    return ok({ user, emailChanged });
  } catch (e) {
    return mapIdentityError(e);
  }
}
