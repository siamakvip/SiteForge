import { requirePageUser } from "@/lib/auth";
import { getLocale, getT } from "@/i18n";
import { db } from "@/lib/db";
import { getUserQuota } from "@/modules/ai-gateway/quota";
import { Wizard, type ShowcaseCard } from "@/components/wizard";

export default async function NewSitePage() {
  const user = await requirePageUser();
  const { t, locale } = await getT();

  const [showcases, quota] = await Promise.all([
    db.showcase.findMany({ orderBy: [{ featured: "desc" }, { createdAt: "desc" }], take: 9 }),
    getUserQuota(user.id),
  ]);

  const cards: ShowcaseCard[] = showcases.map((s) => ({
    slug: s.slug,
    title: s.title,
    tags: s.tags,
    coverGradient: s.coverGradient,
  }));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">{t("wiz.title")}</h1>
        <p className="mt-1.5 text-sm text-slate-400">{t("wiz.subtitle")}</p>
      </div>
      <Wizard locale={locale} showcases={cards} quota={quota} />
    </div>
  );
}
