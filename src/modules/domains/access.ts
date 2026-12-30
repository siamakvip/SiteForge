// Access control for domain assets (spec §4: customer-level + domain-level
// access control, IDOR prevention). Pure + unit-tested; API routes call
// assertDomainAccess BEFORE any read/write on a ManagedDomain / DomainOrder.

import type { ManagedDomain, DomainOrder } from "@/generated/prisma/client";

export type AccessActor = { id: string; role: string };

/** Coded forbidden error (lib/api errorResponse maps by code). */
export function forbiddenError(): Error & { code: string } {
  const e = new Error("DOMAINS_FORBIDDEN") as Error & { code: string };
  e.code = "DOMAINS_FORBIDDEN";
  return e;
}

function throwForbidden(): never {
  throw forbiddenError();
}

export function assertDomainAccess(
  domain: Pick<ManagedDomain, "ownerId">,
  actor: AccessActor
): void {
  if (actor.role === "ADMIN") return;
  if (domain.ownerId === actor.id) return;
  throwForbidden();
}

export function assertOrderAccess(
  order: Pick<DomainOrder, "ownerId">,
  actor: AccessActor
): void {
  if (actor.role === "ADMIN") return;
  if (order.ownerId === actor.id) return;
  throwForbidden();
}
