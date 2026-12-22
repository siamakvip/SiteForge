import { getT } from "@/i18n";
import { SiteNav } from "@/components/site-nav";
import { AuthForm } from "@/components/auth-form";

export default async function LoginPage() {
  const { t, locale } = await getT();
  return (
    <div className="flex min-h-screen flex-col">
      <SiteNav />
      <main className="grid flex-1 place-items-center px-4 py-12">
        <AuthForm mode="login" locale={locale} />
      </main>
    </div>
  );
}
