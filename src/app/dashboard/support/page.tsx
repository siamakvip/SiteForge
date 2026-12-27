import { requirePageUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { listWorkspaceSites } from "@/modules/identity/site-access";
import { SupportTickets } from "@/components/support-tickets";

export default async function SupportPage() {
  const user = await requirePageUser();
  const { locale } = await getT();
  const sites = await listWorkspaceSites(user);

  return (
    <div className="mx-auto max-w-4xl">
      <SupportTickets locale={locale} sites={sites.map((s) => ({ id: s.id, name: s.name }))} />
    </div>
  );
}
