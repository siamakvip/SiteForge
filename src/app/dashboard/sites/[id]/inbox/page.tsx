// P3 (ENGINE-PIVOT): the site widget inbox — contact-form submissions and
// newsletter subscribers collected by the serve-time-injected widgets.
// Data loads server-side; actions (mark read / delete) go through the owner
// APIs (/api/sites/[id]/messages and /api/sites/[id]/subscribers).

import { notFound } from "next/navigation";
import Link from "next/link";
import { Inbox } from "lucide-react";
import { requirePageUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { getSiteForOwnerOrAdmin } from "@/modules/builder/site-service";
import { db } from "@/lib/db";
import { MessagesInbox } from "@/components/messages-inbox";

export default async function InboxPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser();
  const { t, locale } = await getT();

  const site = await getSiteForOwnerOrAdmin(id, user);
  if (!site) notFound();

  const [submissions, subscribers] = await Promise.all([
    db.formSubmission.findMany({ where: { siteId: site.id }, orderBy: { createdAt: "desc" }, take: 200 }),
    db.newsletterSubscriber.findMany({ where: { siteId: site.id }, orderBy: { createdAt: "desc" }, take: 200 }),
  ]);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-white sm:text-3xl">
            <Inbox className="h-6 w-6 text-indigo-300" />
            {t("ib.title")} — {site.name}
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">{t("ib.subtitle")}</p>
        </div>
        <Link
          href={`/dashboard/sites/${site.id}/publish`}
          className="inline-flex h-9 items-center rounded-xl border border-line bg-white/[0.02] px-4 text-xs font-medium text-slate-200 hover:bg-white/[0.06]"
        >
          {t("ib.backToPublish")}
        </Link>
      </div>

      <MessagesInbox
        siteId={site.id}
        locale={locale}
        initialSubmissions={submissions.map((s) => ({
          id: s.id,
          pageSlug: s.pageSlug,
          name: s.name,
          email: s.email,
          message: s.message,
          read: s.read,
          createdAt: s.createdAt.toISOString(),
        }))}
        initialSubscribers={subscribers.map((s) => ({
          id: s.id,
          pageSlug: s.pageSlug,
          email: s.email,
          createdAt: s.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}
