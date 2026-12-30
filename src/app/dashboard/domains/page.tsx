import { getT } from "@/i18n";
import { requirePageUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { resolveDomainAdapter } from "@/modules/domains/adapters";
import { DomainsView } from "@/components/domains/domains-view";
import { GrowthSlot } from "@/components/growth/growth-slot";

export default async function DashboardDomainsPage() {
  const user = await requirePageUser();
  const { locale } = await getT();

  const [domains, orders, resolution] = await Promise.all([
    db.managedDomain.findMany({
      where: { ownerId: user.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true, name: true, unicodeName: true, tld: true, status: true,
        expiresAt: true, autoRenew: true, salePriceUsdCents: true, currency: true,
        createdAt: true,
        siteDomains: { select: { id: true, siteId: true, domain: true, status: true } },
      },
    }),
    db.domainOrder.findMany({
      where: { ownerId: user.id, status: { in: ["PENDING_PAYMENT", "PAID", "SUBMITTED", "PENDING_UNKNOWN", "REFUND_PENDING"] } },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: { id: true, action: true, status: true, name: true, createdAt: true },
    }),
    resolveDomainAdapter().catch(() => ({ ok: false as const, error: "DOMAINS_NOT_CONFIGURED" as const, provider: null })),
  ]);

  return (
    <div className="space-y-6">
      {/* Growth engine — context suggestion beside the domain search flow */}
      <GrowthSlot placement="domain_search" variant="banner" locale={locale} />
      <DomainsView
        locale={locale}
        enabled={resolution.ok}
        provider={resolution.ok ? resolution.adapter.provider : null}
        initialDomains={domains.map((d) => ({ ...d, expiresAt: d.expiresAt?.toISOString() ?? null, createdAt: d.createdAt.toISOString() }))}
        pendingOrders={orders.map((o) => ({ ...o, createdAt: o.createdAt.toISOString() }))}
      />
    </div>
  );
}

