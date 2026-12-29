import type { NextRequest } from "next/server";
import { loginUser } from "@/modules/identity/auth-service";
import { createSession } from "@/lib/auth";
import { bad, ok } from "@/lib/api";
import { isEmail } from "@/lib/validate";
import { allow, clientIp } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  // Brute-force throttle: 10 attempts per IP per 5 minutes.
  if (!allow(`login:${clientIp(req)}`, 10, 5 * 60_000)) {
    return bad("Too many attempts. Please wait a few minutes.", 429);
  }

  const body = (await req.json().catch(() => null)) as {
    email?: string;
    password?: string;
  } | null;

  if (!isEmail(body?.email) || typeof body?.password !== "string") {
    return bad("Invalid email or password.", 400);
  }

  const user = await loginUser({ email: body.email, password: body.password });
  if (!user) return bad("Invalid email or password.", 401);
  if (user.suspended) return bad("Forbidden", 403);

  await createSession(user);
  return ok({
    id: user.id,
    role: user.role,
    redirect: user.role === "ADMIN" ? "/admin" : "/dashboard",
  });
}
