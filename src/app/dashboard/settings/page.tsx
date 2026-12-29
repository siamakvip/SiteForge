import { requirePageUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { SettingsForms } from "@/components/settings-forms";

export default async function SettingsPage() {
  const user = await requirePageUser();
  const { t, locale } = await getT();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">{t("set.title")}</h1>
        <p className="mt-1.5 text-sm text-slate-400">{t("set.sub")}</p>
      </div>
      <SettingsForms locale={locale} user={{ name: user.name, email: user.email }} />
    </div>
  );
}
