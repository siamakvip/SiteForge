import { requirePageAdmin } from "@/lib/auth";
import { AdminShowcasePanel } from "@/components/admin-showcase";

export default async function AdminShowcasePage() {
  await requirePageAdmin();
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Showcase</h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Manage showcase entries shown on the public gallery and landing page.
        </p>
      </div>
      <AdminShowcasePanel />
    </div>
  );
}
