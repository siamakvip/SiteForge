import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type = "text", ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    className={cn(
      "h-11 w-full rounded-xl border border-line bg-white/[0.03] px-3.5 text-sm text-slate-100 placeholder:text-slate-500 transition-colors focus:border-accent/50 focus:outline-none focus:ring-2 focus:ring-accent/25 disabled:opacity-50",
      className
    )}
    {...props}
  />
));
Input.displayName = "Input";
