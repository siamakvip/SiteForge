import { requirePageAdmin } from "@/lib/auth";
import { AdminTicketsPanel } from "@/components/admin-tickets";

export const dynamic = "force-dynamic";

export default async function AdminTicketsPage() {
  await requirePageAdmin();
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Support tickets</h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Issues reported by users — build failures reported from the progress page include the
          full error and technical log automatically.
        </p>
      </div>
      <AdminTicketsPanel />
    </div>
  );
}
