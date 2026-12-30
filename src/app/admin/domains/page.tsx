import { requirePageAdmin } from "@/lib/auth";
import { AdminDomainsView } from "@/components/admin-domains";

export default async function AdminDomainsPage() {
  await requirePageAdmin();
  return <AdminDomainsView />;
}
