import { requirePageAdmin } from "@/lib/auth";
import { AdminSettingsForm } from "@/components/admin-settings-form";
import { SettingsForms } from "@/components/settings-forms";
import { getAiStatus } from "@/modules/ai-gateway/status";
import { AiStatusStrip } from "@/components/ai-status";

export default async function AdminSettingsPage() {
  const admin = await requirePageAdmin();
  const aiStatus = await getAiStatus();
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Settings</h1>
        <p className="mt-1.5 text-sm text-slate-400">
          System-wide configuration stored in the Setting singleton.
        </p>
      </div>
      <AiStatusStrip status={aiStatus} />
      <AdminSettingsForm />
      <div className="border-t border-line pt-6">
        <h2 className="mb-4 text-lg font-semibold text-white">Your admin account</h2>
        <SettingsForms locale={admin.locale} user={{ name: admin.name, email: admin.email }} />
      </div>
    </div>
  );
}
