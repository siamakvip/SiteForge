import { cn } from "@/lib/utils";

const tones: Record<string, string> = {
  DRAFT: "border-slate-400/25 bg-slate-500/10 text-slate-300",
  PLANNING: "border-amber-400/25 bg-amber-500/10 text-amber-300",
  BUILDING: "border-cyan-400/25 bg-cyan-500/10 text-cyan-300",
  READY: "border-emerald-400/25 bg-emerald-500/10 text-emerald-300",
  FAILED: "border-red-400/25 bg-red-500/10 text-red-300",
  DELETED: "border-slate-400/25 bg-slate-500/10 text-slate-400 line-through",
  ACTIVE: "border-emerald-400/25 bg-emerald-500/10 text-emerald-300",
  CANCELED: "border-slate-400/25 bg-slate-500/10 text-slate-300",
  PAST_DUE: "border-amber-400/25 bg-amber-500/10 text-amber-300",
  ADMIN: "border-violet-400/25 bg-violet-500/10 text-violet-300",
  USER: "border-slate-400/25 bg-slate-500/10 text-slate-300",
  default: "border-line bg-white/5 text-slate-300",
};

export function Badge({
  tone,
  className,
  children,
}: {
  tone?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
        tones[tone ?? "default"] ?? tones.default,
        className
      )}
    >
      {children}
    </span>
  );
}
