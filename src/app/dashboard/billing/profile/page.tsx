import { requirePageUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { db } from "@/lib/db";
import { ProfileForm } from "@/components/finance/profile-form";

/** Billing profile — identity SEPARATE from the auth account (spec §2).
 * Invoices freeze snapshots, so edits never rewrite past documents. */
export default async function BillingProfilePage() {
  const user = await requirePageUser();
  const { t, locale } = await getT();
  const profile = await db.billingProfile.findUnique({ where: { userId: user.id } });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">{t("fin.profile.title")}</h1>
        <p className="mt-1.5 text-sm text-slate-400">{t("fin.profile.sub")}</p>
      </div>

      <div className="rounded-2xl border border-line p-6">
        <ProfileForm
          defaultEmail={user.email}
          locale={locale}
          initial={profile
            ? {
                type: profile.type,
                fullName: profile.fullName,
                companyTaxId: profile.companyTaxId,
                billingEmail: profile.billingEmail,
                phone: profile.phone,
                country: profile.country,
                addressLine1: profile.addressLine1,
                addressLine2: profile.addressLine2,
                city: profile.city,
                state: profile.state,
                postalCode: profile.postalCode,
                preferredCurrency: profile.preferredCurrency,
              }
            : null}
        />
      </div>
    </div>
  );
}
