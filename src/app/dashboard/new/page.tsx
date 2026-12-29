import { requirePageUser } from "@/lib/auth";
import { getLocale, getT } from "@/i18n";
import { db } from "@/lib/db";
import { getUserQuota } from "@/modules/ai-gateway/quota";
import { Wizard, type ShowcaseCard, type TemplateCard } from "@/components/wizard";

export default async function NewSitePage() {
  const user = await requirePageUser();
  const { t, locale } = await getT();

  // Phase 5: templates (kind="template") are surfaced in their own wizard
  // block — the style-reference gallery only shows kind="sample" entries.
  const [showcases, templates, quota] = await Promise.all([
    db.showcase.findMany({
      where: { kind: "sample" },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      take: 9,
    }),
    db.showcase.findMany({ where: { kind: "template" }, orderBy: { createdAt: "asc" } }),
    getUserQuota(user.id),
  ]);

  const cards: ShowcaseCard[] = showcases.map((s) => ({
    slug: s.slug,
    title: s.title,
    tags: s.tags,
    coverGradient: s.coverGradient,
  }));

  const templateCards: TemplateCard[] = templates.map((s) => ({
    slug: s.slug,
    title: s.title,
    description: s.description,
    coverGradient: s.coverGradient,
    locale: s.locale,
    bizType: s.bizType,
    pages: (s.templatePages ?? "").split(",").map((p) => p.trim()).filter(Boolean),
  }));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">{t("wiz.title")}</h1>
        <p className="mt-1.5 text-sm text-slate-400">{t("wiz.subtitle")}</p>
      </div>
      <Wizard locale={locale} showcases={cards} templates={templateCards} quota={quota} />
    </div>
  );
}
