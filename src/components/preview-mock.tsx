// Pure CSS/JSX mock of the SiteForge builder UI for the landing hero.
// No image assets — everything is divs, gradients and skeleton bars.

export function PreviewMock() {
  return (
    <div className="relative mx-auto w-full max-w-4xl">
      <div className="glass rounded-2xl p-2 shadow-[0_40px_120px_rgba(99,102,241,0.15)]">
        <div className="overflow-hidden rounded-xl border border-line bg-bg/90">
          {/* Window chrome */}
          <div className="flex items-center gap-1.5 border-b border-line px-4 py-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-red-400/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
            <span className="ms-4 rounded-md border border-line bg-white/[0.03] px-2.5 py-0.5 text-[10px] text-slate-500">
              siteforge.app/build/aurora
            </span>
          </div>

          <div className="md:grid md:grid-cols-[150px_1fr_230px]">
            {/* Left sidebar */}
            <div className="hidden border-e border-line p-3 md:block">
              <div className="flex items-center gap-2 px-1 pb-3">
                <span className="btn-grad h-5 w-5 rounded-md" />
                <span className="h-2 w-14 rounded bg-white/10" />
              </div>
              {["Home", "Features", "Pricing", "Blog", "Contact"].map((p, i) => (
                <div
                  key={p}
                  className={`mb-1.5 flex items-center gap-2 rounded-lg px-2 py-1.5 text-[11px] ${
                    i === 0 ? "bg-white/[0.06] text-white" : "text-slate-500"
                  }`}
                >
                  <span className={`h-2 w-2 rounded-sm ${i === 0 ? "bg-accent-3" : "bg-white/15"}`} />
                  {p}
                </div>
              ))}
            </div>

            {/* Canvas */}
            <div className="space-y-4 p-4 sm:p-6">
              <div className="rounded-xl border border-indigo-400/20 bg-gradient-to-br from-indigo-500/20 via-violet-500/15 to-cyan-400/10 p-5">
                <div className="h-5 w-3/4 rounded bg-white/15" />
                <div className="mt-2.5 h-3 w-1/2 rounded bg-white/10" />
                <div className="mt-4 flex gap-2">
                  <div className="btn-grad h-7 w-20 rounded-md" />
                  <div className="h-7 w-20 rounded-md border border-line bg-white/5" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="rounded-lg border border-line bg-white/[0.03] p-3">
                    <div className="h-6 w-6 rounded-md bg-accent/40" />
                    <div className="mt-2.5 h-2 w-full rounded bg-white/10" />
                    <div className="mt-1.5 h-2 w-2/3 rounded bg-white/[0.07]" />
                  </div>
                ))}
              </div>
            </div>

            {/* AI chat panel */}
            <div className="hidden flex-col gap-2.5 border-s border-line p-3 md:flex">
              <div className="flex items-center gap-2 px-1 pb-1">
                <span className="animate-pulse-dot h-2 w-2 rounded-full bg-emerald-400" />
                <span className="text-[11px] font-medium text-slate-300">AI Agent</span>
              </div>
              <div className="ms-3 rounded-xl rounded-tl-sm border border-line bg-white/[0.05] p-2.5 text-[10px] leading-relaxed text-slate-300">
                Create a hero with a gradient CTA and a features grid.
              </div>
              <div className="me-3 rounded-xl rounded-tr-sm border border-indigo-400/25 bg-indigo-500/10 p-2.5 text-[10px] leading-relaxed text-indigo-200">
                Done — applied to Home. 1,240 tokens used.
              </div>
              <div className="mt-auto flex items-center gap-2 rounded-lg border border-line bg-white/[0.03] px-2.5 py-2">
                <span className="h-2 w-2/3 rounded bg-white/10" />
                <span className="btn-grad h-5 w-8 rounded-md" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating build-complete card */}
      <div className="glass animate-float absolute -bottom-5 start-6 flex items-center gap-3 rounded-xl px-4 py-3">
        <span className="animate-pulse-dot h-2.5 w-2.5 rounded-full bg-emerald-400" />
        <div>
          <p className="text-xs font-medium text-white">Build complete</p>
          <p className="text-[10px] text-slate-400">4 pages · 12 sections</p>
        </div>
      </div>
    </div>
  );
}
