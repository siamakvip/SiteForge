"use client";

// Admin support insights — analytics for the agentic support desk + learning
// loop. Server page computes everything (support/insights.ts); this component
// renders: volume/resolution stats, token cost, escalation breakdown, the
// 14-day activity trend, and the RECURRING ISSUES section (repeated questions
// + keyword frequency) that tells the admin what to fix or what to teach.

import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, Legend } from "recharts";
import Link from "next/link";
import { MessageSquare, LifeBuoy, Coins, ShieldAlert, BookOpen, Flame } from "lucide-react";
import type { SupportInsights, TopicCluster } from "@/modules/support/insights";

function fmt(n: number): string {
  return n.toLocaleString("en-US");
}

function StatCard({
  label,
  value,
  sub,
  icon: Icon,
}: {
  label: string;
  value: string;
  sub?: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="rounded-2xl border border-line bg-surface/60 p-5">
      <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
        <Icon className="h-3.5 w-3.5" /> {label}
      </div>
      <p className="mt-3 text-2xl font-extrabold text-white">{value}</p>
      {sub ? <p className="mt-1 text-xs text-slate-500">{sub}</p> : null}
    </div>
  );
}

const KIND_LABELS: Record<string, string> = {
  CANNOT_ANSWER: "Agent could not answer",
  HUMAN_REQUESTED: "User asked for a human",
  ABUSE: "Injection abuse locked",
};

const KIND_COLORS: Record<string, string> = {
  CANNOT_ANSWER: "#6366F1",
  HUMAN_REQUESTED: "#F59E0B",
  ABUSE: "#EF4444",
};

function TopicRow({ topic }: { topic: TopicCluster }) {
  const isKeyword = topic.key.startsWith("keyword:");
  return (
    <li className="flex items-start justify-between gap-4 rounded-xl border border-line/70 bg-white/[0.02] px-4 py-3">
      <div className="min-w-0">
        {isKeyword ? (
          <p className="text-sm font-semibold text-indigo-300" dir="auto">
            {topic.key.slice("keyword:".length)}
          </p>
        ) : null}
        <p className={isKeyword ? "truncate text-xs text-slate-400" : "truncate text-sm text-slate-200"} dir="auto">
          {topic.label}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          escalated {topic.count}× ·{" "}
          {topic.sampleTicketIds.length > 0 ? (
            <Link href="/admin/tickets" className="text-indigo-300 underline decoration-dotted hover:text-indigo-200">
              view tickets
            </Link>
          ) : null}
          {topic.draftEntryId ? (
            <>
              {" · "}
              <Link href="/admin/knowledge" className="text-emerald-300 underline decoration-dotted hover:text-emerald-200">
                knowledge draft exists → approve it
              </Link>
            </>
          ) : (
            "no knowledge entry yet — resolve one with an answer to teach the agent"
          )}
        </p>
      </div>
      <span className="shrink-0 rounded-full bg-indigo-500/15 px-2.5 py-1 text-xs font-semibold text-indigo-300">
        {topic.count}×
      </span>
    </li>
  );
}

export function AdminSupportInsights({ insights }: { insights: SupportInsights }) {
  const { conversations, messages, escalations, tokens, abuse, knowledge, topics, trend } = insights;

  const trendData = trend.map((d) => ({
    day: d.day,
    Conversations: d.conversations,
    Escalations: d.escalations,
  }));

  return (
    <div className="space-y-8">
      {/* Volume & outcome */}
      <section>
        <h2 className="text-sm font-semibold text-white">Volume & outcome — last {insights.windowDays} days</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Support conversations"
            value={fmt(conversations.total)}
            sub={`${fmt(messages.userMessages)} user messages · ${fmt(messages.aiAnswers)} AI answers (${messages.answeredRatePct}% answered)`}
            icon={MessageSquare}
          />
          <StatCard
            label="Escalations to you"
            value={fmt(escalations.total)}
            sub={`${fmt(escalations.open)} open · ${fmt(escalations.resolved)} resolved (${fmt(escalations.resolvedWithAnswer)} with an answer) · ${fmt(escalations.regularTickets)} regular tickets`}
            icon={LifeBuoy}
          />
          <StatCard
            label="Support tokens"
            value={fmt(tokens.total)}
            sub={`in ${fmt(tokens.input)} / out ${fmt(tokens.output)} · avg ${fmt(tokens.avgPerAnswer)} per answer`}
            icon={Coins}
          />
          <StatCard
            label="Abuse blocked"
            value={fmt(abuse.conversationsWithStrikes)}
            sub={`${fmt(abuse.lockedConversations)} locked at 3 strikes · ${fmt(abuse.abuseTickets)} ABUSE tickets`}
            icon={ShieldAlert}
          />
        </div>
      </section>

      {/* Escalation breakdown */}
      <section>
        <h2 className="text-sm font-semibold text-white">How escalations were raised</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {Object.entries(escalations.byKind).map(([kind, count]) => (
            <div key={kind} className="rounded-2xl border border-line bg-surface/60 p-4">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: KIND_COLORS[kind] }} />
                <p className="text-xs text-slate-400">{KIND_LABELS[kind] ?? kind}</p>
              </div>
              <p className="mt-2 text-xl font-bold text-white">{fmt(count)}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Escalation rate: {escalations.answeredWithoutAiPct}% of conversations in the window ended in a ticket.
          Resolving one with an answer creates a knowledge draft —{" "}
          <Link href="/admin/knowledge" className="text-indigo-300 underline decoration-dotted hover:text-indigo-200">
            AI knowledge
          </Link>
          .
        </p>
      </section>

      {/* Learning loop status */}
      <section>
        <h2 className="text-sm font-semibold text-white">Learning loop</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard label="Drafts awaiting approval" value={fmt(knowledge.drafts)} icon={BookOpen} />
          <StatCard label="Approved (agent knows)" value={fmt(knowledge.approved)} icon={BookOpen} />
          <StatCard label="Archived" value={fmt(knowledge.archived)} icon={BookOpen} />
        </div>
        {knowledge.topDrafts.length > 0 ? (
          <div className="mt-4 rounded-2xl border border-line bg-surface/60 p-4">
            <h3 className="text-xs font-semibold text-slate-300">Most-asked drafts (approve these first)</h3>
            <ul className="mt-2 space-y-2">
              {knowledge.topDrafts.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-3 text-sm">
                  <span className="truncate text-slate-200">{d.question}</span>
                  <span className="shrink-0 text-xs text-slate-500">
                    asked {fmt(d.askCount)}× · used {fmt(d.usageCount)}× ·{" "}
                    <Link href="/admin/knowledge" className="text-indigo-300 underline decoration-dotted hover:text-indigo-200">
                      review
                    </Link>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      {/* Trend */}
      <section>
        <h2 className="text-sm font-semibold text-white">Activity — last {trend.length} days</h2>
        <div className="mt-3 h-64 rounded-2xl border border-line bg-surface/60 p-5">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={trendData} margin={{ top: 4, right: 8, left: 0, bottom: 4 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis dataKey="day" tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} width={36} />
              <Tooltip
                contentStyle={{
                  background: "#12121C",
                  border: "1px solid rgba(255,255,255,0.08)",
                  borderRadius: 12,
                  color: "#e2e8f0",
                  fontSize: 12,
                }}
                cursor={{ fill: "rgba(255,255,255,0.04)" }}
              />
              <Legend wrapperStyle={{ fontSize: 11, color: "#94a3b8" }} />
              {/* isAnimationActive=false — the bars must be visible in static
                  captures and the data is tiny; animation adds nothing here. */}
              <Bar dataKey="Conversations" fill="#6366F1" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="Escalations" fill="#F59E0B" radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Recurring issues */}
      <section>
        <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
          <Flame className="h-4 w-4 text-amber-400" /> Recurring issues — topics escalated more than once
        </h2>
        {topics.repeatedQuestions.length === 0 && topics.keywordClusters.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-line bg-surface/60 p-5 text-sm text-slate-400">
            No repeated escalation topics yet. When users keep escalating the same question, it shows up here with the
            ticket links and whether a knowledge draft already covers it.
          </p>
        ) : (
          <>
            {topics.repeatedQuestions.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {topics.repeatedQuestions.map((t) => (
                  <TopicRow key={t.key} topic={t} />
                ))}
              </ul>
            ) : null}
            {topics.keywordClusters.length > 0 ? (
              <div className="mt-4">
                <h3 className="text-xs font-semibold text-slate-300">
                  Grouped by shared keyword (catches different wordings of the same problem)
                </h3>
                <ul className="mt-2 space-y-2">
                  {topics.keywordClusters.map((t) => (
                    <TopicRow key={t.key} topic={t} />
                  ))}
                </ul>
              </div>
            ) : null}
          </>
        )}
      </section>

      {/* Keyword frequency */}
      <section>
        <h2 className="text-sm font-semibold text-white">Top keywords across escalation questions</h2>
        {topics.keywords.length === 0 ? (
          <p className="mt-3 text-sm text-slate-400">No escalation questions recorded yet.</p>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            {topics.keywords.map((k) => (
              <span
                key={k.word}
                className="rounded-full border border-line bg-white/[0.03] px-3 py-1 text-xs text-slate-300"
                dir="auto"
              >
                {k.word} <span className="font-semibold text-indigo-300">{fmt(k.count)}×</span>
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Token cost per user */}
      {tokens.topUsers.length > 0 ? (
        <section>
          <h2 className="text-sm font-semibold text-white">Top support-token consumers — last {insights.windowDays} days</h2>
          <ul className="mt-3 divide-y divide-line rounded-2xl border border-line bg-surface/60">
            {tokens.topUsers.map((u) => (
              <li key={u.userId} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <span className="truncate text-slate-200">{u.label}</span>
                <span className="shrink-0 font-mono text-xs text-slate-400">{fmt(u.total)} tokens</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
