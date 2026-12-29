import { requirePageAdmin } from "@/lib/auth";
import { AdminKnowledgePanel } from "@/components/admin-knowledge";

export const dynamic = "force-dynamic";

export default async function AdminKnowledgePage() {
  await requirePageAdmin();
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">AI knowledge</h1>
        <p className="mt-1.5 text-sm text-slate-400">
          What the support agent has learned. Resolving an AI-escalation ticket with an answer
          creates a draft here — approving it teaches the agent. Nothing reaches the model until
          you approve it.
        </p>
      </div>
      <AdminKnowledgePanel />
    </div>
  );
}
