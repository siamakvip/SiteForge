// Admin support insights — analytics for the agentic support desk.
// Aggregates conversations, escalations, tokens, learning-loop status and
// recurring escalation topics (support/insights.ts). Server-computed each
// load; window = last 30 days, trend = last 14 days.

import { requirePageAdmin } from "@/lib/auth";
import { loadSupportInsights } from "@/modules/support/insights";
import { AdminSupportInsights } from "@/components/admin-support-insights";

export const dynamic = "force-dynamic";

export default async function AdminSupportInsightsPage() {
  await requirePageAdmin();
  const insights = await loadSupportInsights();

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Support insights</h1>
        <p className="mt-1.5 text-sm text-slate-400">
          How the AI support agent is doing: conversation volume, escalations and their outcome, token cost,
          learning-loop status — and the recurring questions worth fixing at the root.
        </p>
      </div>
      <AdminSupportInsights insights={insights} />
    </div>
  );
}
