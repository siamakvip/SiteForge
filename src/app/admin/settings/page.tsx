import { requirePageAdmin } from "@/lib/auth";
import { AdminSettingsForm } from "@/components/admin-settings-form";

export default async function AdminSettingsPage() {
  await requirePageAdmin();
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Settings</h1>
        <p className="mt-1.5 text-sm text-slate-400">
          System-wide configuration stored in the Setting singleton.
        </p>
      </div>
      <AdminSettingsForm />
    </div>
  );
}
