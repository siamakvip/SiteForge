// Phase 4 (roadmap, acceptance 2): robots.txt.
//   platform host → allow the public marketing + /s/ pages, disallow app
//                   internals (dashboard/admin/preview/api/site-bridge)
//   site host     → a published site is entirely public on its own host

import { headers } from "next/headers";
import type { MetadataRoute } from "next";
import { hostSurface, platformRobosRules, siteRobotsRules } from "@/modules/publish/seo";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const h = await headers();
  const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000").split(":")[0];
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
  const origin = `${proto}://${host}`;

  const rules =
    hostSurface(host, process.env.PLATFORM_ROOT_HOST) === "site"
      ? siteRobotsRules(origin)
      : platformRobosRules(origin);
  return rules;
}
