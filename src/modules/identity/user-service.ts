// Identity module — user service (profile, password, admin user management).

import bcrypt from "bcryptjs";
import { db } from "@/lib/db";

export async function updateProfile(
  userId: string,
  data: { name?: string; locale?: string }
) {
  return db.user.update({
    where: { id: userId },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.locale !== undefined ? { locale: data.locale } : {}),
    },
    select: { id: true, name: true, email: true, locale: true },
  });
}

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string
) {
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) throw new Error("USER_NOT_FOUND");
  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) throw new Error("WRONG_PASSWORD");
  const passwordHash = await bcrypt.hash(newPassword, 10);
  await db.user.update({ where: { id: userId }, data: { passwordHash } });
}

// ---------- Admin ----------

export async function listUsers(q?: string) {
  return db.user.findMany({
    where: q
      ? {
          OR: [
            { email: { contains: q } },
            { name: { contains: q } },
          ],
        }
      : undefined,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      suspended: true,
      createdAt: true,
      _count: { select: { sites: true } },
    },
  });
}

export async function setUserSuspended(userId: string, suspended: boolean) {
  return db.user.update({
    where: { id: userId },
    data: { suspended },
    select: { id: true, suspended: true },
  });
}

export async function setUserRole(userId: string, role: "ADMIN" | "USER") {
  return db.user.update({
    where: { id: userId },
    data: { role },
    select: { id: true, role: true },
  });
}

export async function getUserDetail(userId: string) {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      suspended: true,
      locale: true,
      createdAt: true,
      sites: {
        orderBy: { createdAt: "desc" },
        select: { id: true, name: true, status: true, published: true, createdAt: true },
      },
    },
  });
  if (!user) return null;

  const usage = await db.aiCall.aggregate({
    where: { userId },
    _sum: { inputTokens: true, outputTokens: true },
    _count: true,
  });

  return {
    user,
    usage: {
      tokens: (usage._sum.inputTokens ?? 0) + (usage._sum.outputTokens ?? 0),
      calls: usage._count,
    },
  };
}
