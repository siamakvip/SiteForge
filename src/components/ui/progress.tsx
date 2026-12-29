import { cn } from "@/lib/utils";

export function Progress({
  value,
  className,
}: {
  /** 0–100 */
  value: number;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("h-2 w-full overflow-hidden rounded-full bg-white/[0.06]", className)}
    >
      <div className="h-full rounded-full btn-grad transition-all duration-500" style={{ width: `${pct}%` }} />
    </div>
  );
}
