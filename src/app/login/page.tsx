import { getT } from "@/i18n";
import { PubShell } from "@/components/pub-shell";
import { AuthForm } from "@/components/auth-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ stale?: string }>;
}) {
  const { t, locale } = await getT();
  const { stale } = await searchParams;
  return (
    <PubShell>
      <div className="grid place-items-center py-10">
        <AuthForm mode="login" locale={locale} stale={stale === "1"} />
      </div>
    </PubShell>
  );
}
