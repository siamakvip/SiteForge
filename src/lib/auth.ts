// Auth glue: JWT sessions (jose) in an httpOnly cookie, plus page/API guards.
// JWT verification logic is duplicated in src/middleware.ts because middleware
// runs in the edge runtime and must not import the Prisma client.

import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { redirect } from "next/navigation";
import type { NextResponse } from "next/server";
import type { User } from "@prisma/client";
import { db } from "./db";
import { bad } from "./api";

export const SESSION_COOKIE = "sf_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

function secret() {
  return new TextEncoder().encode(
    process.env.AUTH_SECRET ?? "siteforge-phase-a-dev-secret-change-me-9f2b7c"
  );
}

export type SessionPayload = {
  sub: string;
  email: string;
  role: string;
  name: string;
};

export async function createSession(user: {
  id: string;
  email: string;
  role: string;
  name: string;
}) {
  const token = await new SignJWT({ email: user.email, role: user.role, name: user.name })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(secret());

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    if (!payload.sub) return null;
    return {
      sub: payload.sub,
      email: String(payload.email ?? ""),
      role: String(payload.role ?? "USER"),
      name: String(payload.name ?? ""),
    };
  } catch {
    return null;
  }
}

export async function destroySession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

// ---------- Page guards (redirect on failure) ----------

export async function requirePageUser(): Promise<User> {
  const session = await getSession();
  if (!session) redirect("/login");
  const user = await db.user.findUnique({ where: { id: session.sub } });
  if (!user) redirect("/login");
  if (user.suspended) redirect("/suspended");
  return user;
}

export async function requirePageAdmin(): Promise<User> {
  const user = await requirePageUser();
  if (user.role !== "ADMIN") redirect("/dashboard");
  return user;
}

// ---------- API guards (return discriminated union) ----------

export type ApiGuard =
  | { ok: true; user: User }
  | { ok: false; response: NextResponse };

export async function requireApiUser(): Promise<ApiGuard> {
  const session = await getSession();
  if (!session) return { ok: false, response: bad("Unauthorized", 401) };
  const user = await db.user.findUnique({ where: { id: session.sub } });
  if (!user) return { ok: false, response: bad("Unauthorized", 401) };
  if (user.suspended) return { ok: false, response: bad("Forbidden", 403) };
  return { ok: true, user };
}

export async function requireApiAdmin(): Promise<ApiGuard> {
  const guard = await requireApiUser();
  if (!guard.ok) return guard;
  if (guard.user.role !== "ADMIN") {
    return { ok: false, response: bad("Forbidden", 403) };
  }
  return guard;
}
