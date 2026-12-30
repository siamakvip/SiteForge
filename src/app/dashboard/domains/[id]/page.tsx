import Link from "next/link";
import { requirePageUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { db } from "@/lib/db";
import { resolveDomainAdapter } from "@/modules/domains/adapters";
import { DomainDetailView, type DomainDetailData } from "@/components/domains/domain-detail";
import { GrowthSlot } from "@/components/growth/growth-slot";

/**
 * Domain detail — resolves EITHER a ManagedDomain asset id OR a DomainOrder
 * id (pending purchases link here before the asset exists).
 */
export default async function DomainDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePageUser();
  const { t, locale } = await getT();
  const { id } = await params;
  void t;

  const isAdmin = user.role === "ADMIN";
  const [domain, order] = await Promise.all([
    db.managedDomain.findUnique({
      where: { id },
      include: { siteDomains: { select: { id: true, siteId: true, domain: true, status: true } } },
    }),
    db.domainOrder.findUnique({
      where: { id },
      select: { id: true, action: true, status: true, name: true, unicodeName: true, periodYears: true, salePriceUsdCents: true, purchasePriceUsdCents: true, currency: true, errorCode: true, errorMessage: true, createdAt: true, ownerId: true, domainId: true },
    }),
  ]);

  const ownedDomain = domain && (isAdmin || domain.ownerId === user.id) ? domain : null;
  const ownedOrder = order && (isAdmin || order.ownerId === user.id) ? order : null;
  if (!ownedDomain && !ownedOrder) {
    return (
      <div className="mx-auto max-w-3xl p-8 text-sm text-slate-400">
        DOMAIN_NOT_FOUND — <Link href="/dashboard/domains" className="text-accent hover:underline">{t("dmt.backToList")}</Link>
      </div>
    );
  }

  const sites = await db.site.findMany({
    where: { ownerId: user.id, deletedAt: null },
    select: { id: true, name: true },
    orderBy: { createdAt: "desc" },
  });

  const events = ownedDomain
    ? await db.domainEvent.findMany({
        where: { domainId: ownedDomain.id },
        orderBy: { createdAt: "desc" },
        take: 60,
        select: { id: true, type: true, detailJson: true, actorRole: true, createdAt: true },
      })
    : ownedOrder
      ? await db.domainEvent.findMany({
          where: { orderId: ownedOrder.id },
          orderBy: { createdAt: "desc" },
          take: 60,
          select: { id: true, type: true, detailJson: true, actorRole: true, createdAt: true },
        })
      : [];

  const resolution = await resolveDomainAdapter().catch(() => null);
  const data: DomainDetailData = {
    kind: ownedDomain ? "domain" : "order",
    domain: ownedDomain
      ? {
          id: ownedDomain.id,
          name: ownedDomain.name,
          unicodeName: ownedDomain.unicodeName,
          tld: ownedDomain.tld,
          status: ownedDomain.status,
          expiresAt: ownedDomain.expiresAt?.toISOString() ?? null,
          registeredAt: ownedDomain.registeredAt?.toISOString() ?? null,
          autoRenew: ownedDomain.autoRenew,
          nameservers: Array.isArray(ownedDomain.nameserversJson) ? (ownedDomain.nameserversJson as string[]) : [],
          salePriceUsdCents: ownedDomain.salePriceUsdCents,
          currency: ownedDomain.currency,
          contactMasked: true,
          siteDomains: ownedDomain.siteDomains,
        }
      : null,
    order: ownedOrder
      ? {
          id: ownedOrder.id,
          action: ownedOrder.action,
          status: ownedOrder.status,
          name: ownedOrder.name,
          periodYears: ownedOrder.periodYears,
          salePriceUsdCents: ownedOrder.salePriceUsdCents,
          errorCode: ownedOrder.errorCode,
          errorMessage: ownedOrder.errorMessage,
          createdAt: ownedOrder.createdAt.toISOString(),
        }
      : null,
    events: events.map((e) => ({ id: e.id, type: e.type, detail: (e.detailJson ?? null) as Record<string, unknown> | null, actorRole: e.actorRole, createdAt: e.createdAt.toISOString() })),
    sites,
    providerCapabilities: resolution?.ok ? Array.from(resolution.adapter.capabilities) : [],
  };

  return (
    <div className="space-y-4">
      {/* Growth engine — essential renewal/expiry reminders keyed off THIS
          domain via the ownership-verified context (spec §5B/§7). */}
      <GrowthSlot placement="domain_detail" variant="banner" locale={locale} domainId={id} />
      <DomainDetailView data={data} locale={locale} />
    </div>
  );
}
