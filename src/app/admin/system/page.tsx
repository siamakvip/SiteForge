import { requirePageAdmin } from "@/lib/auth";
import { SystemUpdatePanel } from "@/components/admin-system-update";

export const metadata = { title: "System updates — SiteForge Admin" };

export default async function AdminSystemPage() {
  await requirePageAdmin();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Updates</h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Update the app in place from the UI — no SSH needed. The updater pulls
          from the git remote, reinstalls dependencies, syncs the database,
          rebuilds and signals a restart.
        </p>
      </div>
      <SystemUpdatePanel />
    </div>
  );
}
