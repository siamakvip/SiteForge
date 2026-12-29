// Identity module — user service (profile, email/password, admin user management).

import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { getEffectiveLimits } from "@/modules/billing/billing-service";
import { getEffectiveSupportLimits } from "@/modules/support/config";
import { monthStart } from "@/modules/analytics/usage";

// Service errors are thrown as bare Error codes; route handlers map them to
// HTTP responses (see src/lib/api.ts STATUS_BY_ERROR and route-level maps).
// Codes: WRONG_PASSWORD, EMAIL_TAKEN, USER_NOT_FOUND,
//        CANNOT_MODIFY_SELF, LAST_ACTIVE_ADMIN.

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
    select: { id: true, name: true, email: true, locale: true, role: true },
  });
}

/**
 * Change the account email. Requires the current password.
 * Emails are stored lowercase (register/login normalize with toLowerCase()),
 * so lowercasing here keeps uniqueness checks case-insensitive and consistent.
 * Returns the new email.
 */
export async function updateEmail(
  userId: string,
  newEmailRaw: string,
  currentPassword: string
) {
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) throw new Error("USER_NOT_FOUND");

  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) throw new Error("WRONG_PASSWORD");

  const email = newEmailRaw.trim().toLowerCase();
  const existing = await db.user.findUnique({ where: { email } });
  if (existing && existing.id !== userId) throw new Error("EMAIL_TAKEN");

  await db.user.update({ where: { id: userId }, data: { email } });
  return email;
}

/**
 * Change password. Throws WRONG_PASSWORD if the current password check fails.
 * Other sessions are NOT revoked (stateless JWTs); the current session cookie
 * stays valid because the JWT payload does not embed the password hash.
 */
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

/** Active admins excluding one user (used for the last-admin guard). */
async function otherActiveAdminCount(excludeUserId: string) {
  return db.user.count({
    where: { role: "ADMIN", suspended: false, id: { not: excludeUserId } },
  });
}

/**
 * Admin user management guards (server-side, source of truth):
 * - an admin can never suspend/unsuspend or change the role of their OWN
 *   account (CANNOT_MODIFY_SELF);
 * - suspending an admin, or demoting one, is blocked when no OTHER active
 *   admin would remain (LAST_ACTIVE_ADMIN).
 */
async function assertNotSelfAndNotLastAdmin(
  userId: string,
  callerId: string,
  removesAdmin: boolean
) {
  if (userId === callerId) throw new Error("CANNOT_MODIFY_SELF");
  if (removesAdmin && (await otherActiveAdminCount(userId)) === 0) {
    throw new Error("LAST_ACTIVE_ADMIN");
  }
}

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
      // Management essentials: soft-deleted sites don't count as the user's
      // sites (filtered relation count, Prisma ≥ 4.16).
      _count: { select: { sites: { where: { status: { not: "DELETED" } } } } },
    },
  });
}

export async function setUserSuspended(
  userId: string,
  suspended: boolean,
  callerId: string
) {
  const target = await db.user.findUnique({ where: { id: userId } });
  if (!target) throw new Error("USER_NOT_FOUND");
  await assertNotSelfAndNotLastAdmin(userId, callerId, target.role === "ADMIN" && suspended);
  return db.user.update({
    where: { id: userId },
    data: { suspended },
    select: { id: true, suspended: true },
  });
}

export async function setUserRole(
  userId: string,
  role: "ADMIN" | "USER",
  callerId: string
) {
  const target = await db.user.findUnique({ where: { id: userId } });
  if (!target) throw new Error("USER_NOT_FOUND");
  await assertNotSelfAndNotLastAdmin(userId, callerId, target.role === "ADMIN" && role !== "ADMIN");
  return db.user.update({
    where: { id: userId },
    data: { role },
    select: { id: true, role: true },
  });
}

/**
 * Admin-set per-user limits (management essentials). Passing null clears the
 * override (the user falls back to their active plan). Values must be
 * non-negative integers; 0 is legal (e.g. sitesLimitOverride = 0 blocks new
 * sites without suspending the account).
 */
export async function setUserLimits(
  userId: string,
  limits: {
    sitesLimit?: number | null;
    tokenQuota?: number | null;
    supportQuota?: number | null;
    supportTokenQuota?: number | null;
  }
) {
  const target = await db.user.findUnique({ where: { id: userId } });
  if (!target) throw new Error("USER_NOT_FOUND");

  const data: {
    sitesLimitOverride?: number | null;
    tokenQuotaOverride?: number | null;
    supportQuotaOverride?: number | null;
    supportTokenQuotaOverride?: number | null;
  } = {};
  if (limits.sitesLimit !== undefined) {
    if (limits.sitesLimit !== null && (!Number.isInteger(limits.sitesLimit) || limits.sitesLimit < 0)) {
      throw new Error("INVALID_LIMIT");
    }
    data.sitesLimitOverride = limits.sitesLimit;
  }
  if (limits.tokenQuota !== undefined) {
    if (limits.tokenQuota !== null && (!Number.isInteger(limits.tokenQuota) || limits.tokenQuota < 0)) {
      throw new Error("INVALID_LIMIT");
    }
    data.tokenQuotaOverride = limits.tokenQuota;
  }
  // Support agent overrides — same validation; null clears back to plan.
  if (limits.supportQuota !== undefined) {
    if (limits.supportQuota !== null && (!Number.isInteger(limits.supportQuota) || limits.supportQuota < 0)) {
      throw new Error("INVALID_LIMIT");
    }
    data.supportQuotaOverride = limits.supportQuota;
  }
  if (limits.supportTokenQuota !== undefined) {
    if (
      limits.supportTokenQuota !== null &&
      (!Number.isInteger(limits.supportTokenQuota) || limits.supportTokenQuota < 0)
    ) {
      throw new Error("INVALID_LIMIT");
    }
    data.supportTokenQuotaOverride = limits.supportTokenQuota;
  }

  return db.user.update({
    where: { id: userId },
    data,
    select: {
      id: true,
      sitesLimitOverride: true,
      tokenQuotaOverride: true,
      supportQuotaOverride: true,
      supportTokenQuotaOverride: true,
    },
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
      sitesLimitOverride: true,
      tokenQuotaOverride: true,
      supportQuotaOverride: true,
      supportTokenQuotaOverride: true,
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

  // Quota-sizing data (soft-overdraft policy): this month's real usage and
  // how far past the quota the user actually ran — the admin sets
  // tokenQuotaOverride from these numbers instead of guessing.
  const monthAgg = await db.aiCall.aggregate({
    where: { userId, provider: { not: "mock" }, createdAt: { gte: monthStart() } },
    _sum: { inputTokens: true, outputTokens: true },
  });
  const overdraftAgg = await db.aiCall.aggregate({
    where: { userId, provider: { not: "mock" }, createdAt: { gte: monthStart() }, overdraft: true },
    _sum: { inputTokens: true, outputTokens: true },
    _count: { _all: true },
  });

  // Effective limits + plan defaults for the admin limits editor.
  const limits = await getEffectiveLimits(userId);
  const supportLimits = await getEffectiveSupportLimits(userId);
  const activeSites = user.sites.filter((s) => s.status !== "DELETED").length;

  return {
    user: { ...user, sites: user.sites },
    usage: {
      tokens: (usage._sum.inputTokens ?? 0) + (usage._sum.outputTokens ?? 0),
      calls: usage._count,
      monthTokens: (monthAgg._sum.inputTokens ?? 0) + (monthAgg._sum.outputTokens ?? 0),
      overdraftTokens: (overdraftAgg._sum.inputTokens ?? 0) + (overdraftAgg._sum.outputTokens ?? 0),
      overdraftCalls: overdraftAgg._count._all,
    },
    limits: {
      sitesLimit: limits.sitesLimit,
      tokenQuota: limits.tokenQuota,
      planName: limits.planName,
      sitesLimitSource: limits.sitesLimitSource,
      tokenQuotaSource: limits.tokenQuotaSource,
      activeSites,
    },
    supportLimits: {
      messagesQuota: supportLimits.messagesQuota,
      tokensQuota: supportLimits.tokensQuota,
      messagesSource: supportLimits.messagesSource,
    },
  };
}
