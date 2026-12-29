import { getT } from "@/i18n";
import { PubShell } from "@/components/pub-shell";
import { AuthForm } from "@/components/auth-form";

export default async function RegisterPage() {
  const { t, locale } = await getT();
  return (
    <PubShell>
      <div className="grid place-items-center py-10">
        <AuthForm mode="register" locale={locale} />
      </div>
    </PubShell>
  );
}
