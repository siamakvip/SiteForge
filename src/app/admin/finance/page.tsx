import { requirePageAdmin } from "@/lib/auth";
import { AdminFinanceView } from "@/components/admin-finance";

export default async function AdminFinancePage() {
  await requirePageAdmin();
  return <AdminFinanceView />;
}
