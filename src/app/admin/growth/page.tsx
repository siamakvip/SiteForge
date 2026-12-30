import { requirePageAdmin } from "@/lib/auth";
import { AdminGrowthPanel } from "@/components/admin-growth";

export default async function AdminGrowthPage() {
  await requirePageAdmin();
  return <AdminGrowthPanel />;
}
