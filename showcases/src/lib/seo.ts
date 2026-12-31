import type { Metadata } from "next";

/** Metadata helper for showcase pages (static export). */
export function pageMeta(opts: {
  site: string;
  title: string;
  description: string;
  lang: "fa" | "en";
  ogImage?: string;
}): Metadata {
  const full = `${opts.site} | ${opts.title}`;
  return {
    title: full,
    description: opts.description,
    openGraph: {
      title: full,
      description: opts.description,
      locale: opts.lang === "fa" ? "fa_IR" : "en_US",
      type: "website",
      ...(opts.ogImage ? { images: [opts.ogImage] } : {}),
    },
  };
}
