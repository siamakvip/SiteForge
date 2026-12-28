import { getT } from "@/i18n";
import { SiteNav } from "@/components/site-nav";
import { AuthForm } from "@/components/auth-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ stale?: string }>;
}) {
  const { t, locale } = await getT();
  const { stale } = await searchParams;
  return (
    <div className="flex min-h-screen flex-col">
      <SiteNav />
      <main className="grid flex-1 place-items-center px-4 py-12">
        <AuthForm mode="login" locale={locale} stale={stale === "1"} />
      </main>
    </div>
  );
}
