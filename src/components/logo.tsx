import Link from "next/link";
import { Layers } from "lucide-react";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5" aria-label="SiteForge home">
      <span className="btn-grad grid h-8 w-8 place-items-center rounded-lg text-white">
        <Layers className="h-4 w-4" />
      </span>
      <span className="text-base font-bold tracking-tight text-white">
        Site<span className="text-grad">Forge</span>
      </span>
    </Link>
  );
}
