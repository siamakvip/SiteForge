import { requirePageAdmin } from "@/lib/auth";
import { AdminSitesPanel } from "@/components/admin-sites";

export default async function AdminSitesPage() {
  await requirePageAdmin();
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Sites</h1>
        <p className="mt-1.5 text-sm text-slate-400">
          All sites on the platform. Delete is soft — the site stays restorable, stops counting
          toward its owner's plan limit, and its preview 404s immediately.
        </p>
      </div>
      <AdminSitesPanel />
    </div>
  );
}
