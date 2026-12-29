import { requirePageUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { listWorkspaceSites } from "@/modules/identity/site-access";
import { SupportTickets } from "@/components/support-tickets";
import { SupportChat } from "@/components/support-chat";

export default async function SupportPage() {
  const user = await requirePageUser();
  const { locale } = await getT();
  const sites = await listWorkspaceSites(user);

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      {/* AI support chat — instant answers; escalates to a ticket when needed.
          The floating widget opens the SAME conversation, so both surfaces
          share one history. */}
      <SupportChat locale={locale} variant="page" />
      <SupportTickets locale={locale} sites={sites.map((s) => ({ id: s.id, name: s.name }))} />
    </div>
  );
}
