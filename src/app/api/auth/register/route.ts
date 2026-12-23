import type { NextRequest } from "next/server";
import { registerUser } from "@/modules/identity/auth-service";
import { createSession } from "@/lib/auth";
import { bad, ok } from "@/lib/api";
import { isEmail } from "@/lib/validate";
import { allow, clientIp } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  // Signup flood throttle: 5 accounts per IP per 10 minutes. Production only —
  // dev/e2e loops create accounts constantly and are not a threat model.
  if (process.env.NODE_ENV === "production" && !allow(`register:${clientIp(req)}`, 5, 10 * 60_000)) {
    return bad("Too many attempts. Please wait a few minutes.", 429);
  }

  const body = (await req.json().catch(() => null)) as {
    email?: string;
    password?: string;
    name?: string;
  } | null;

  if (!isEmail(body?.email)) return bad("Please enter a valid email address.");
  if (typeof body?.password !== "string" || body.password.length < 8) {
    return bad("Password must be at least 8 characters.");
  }
  if (typeof body?.name !== "string" || body.name.trim().length < 2) {
    return bad("Please enter your name.");
  }

  try {
    const user = await registerUser({
      email: body.email,
      password: body.password,
      name: body.name.trim(),
    });
    await createSession(user);
    return ok({ id: user.id, role: user.role, redirect: "/dashboard" });
  } catch (e: unknown) {
    if (
      typeof e === "object" &&
      e !== null &&
      "code" in e &&
      (e as { code?: string }).code === "P2002"
    ) {
      return bad("An account with this email already exists.", 409);
    }
    return bad("Something went wrong. Please try again.", 500);
  }
}
