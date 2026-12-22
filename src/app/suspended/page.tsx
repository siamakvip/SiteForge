import { getT } from "@/i18n";
import { ShieldAlert } from "lucide-react";
import { SignOutButton } from "@/components/signout-button";

export default async function SuspendedPage() {
  const { t } = await getT();
  return (
    <main className="grid min-h-screen place-items-center px-4">
      <div className="glass w-full max-w-md rounded-2xl p-8 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-red-500/25 bg-red-500/10 text-red-300">
          <ShieldAlert className="h-7 w-7" />
        </span>
        <h1 className="mt-5 text-xl font-bold text-white">{t("susp.title")}</h1>
        <p className="mt-2.5 text-sm leading-relaxed text-slate-400">{t("susp.desc")}</p>
        <div className="mt-7 flex justify-center">
          <SignOutButton label={t("nav.signOut")} />
        </div>
      </div>
    </main>
  );
}
