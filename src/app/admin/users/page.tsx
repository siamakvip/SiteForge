import { requirePageAdmin } from "@/lib/auth";
import { AdminUsersPanel } from "@/components/admin-users";

export default async function AdminUsersPage() {
  await requirePageAdmin();
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Users</h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Search, suspend and manage roles. Click a name to open details.
        </p>
      </div>
      <AdminUsersPanel />
    </div>
  );
}
