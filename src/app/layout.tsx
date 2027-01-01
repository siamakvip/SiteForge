import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import { getLocale } from "@/i18n";
import { localeDir } from "@/i18n/locales";
import { absoluteBaseUrl } from "@/lib/base-url";
import { getSystemSettings } from "@/modules/ai-gateway/config";
import { ToastProvider } from "@/components/ui/toast";
import { LogoRestart } from "@/components/logo-restart";

// Root layout reads cookies + the DB-driven Setting singleton, so every route
// renders dynamically.
export const dynamic = "force-dynamic";

// metadataBase from PUBLIC_BASE_URL (env) — stable canonical/OG resolution
// even though the production domain is not final (0.19.0). Public pages
// override title/description/alternates per locale.
export async function generateMetadata(): Promise<Metadata> {
  const base = await absoluteBaseUrl().catch(() => "http://localhost:3000");
  return {
    metadataBase: new URL(base),
    title: "SiteForge — AI-native website builder",
    description:
      "Describe your site, confirm the AI plan, and ship a production-ready website.",
  };
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  const dir = localeDir(locale);

  // Umami analytics config is DB-driven; injected when umamiUrl is set.
  const settings = await getSystemSettings().catch(() => null);
  const umamiEnabled = Boolean(settings?.umamiUrl);

  return (
    <html lang={locale} dir={dir} suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        {/* Fonts via CDN — deliberately NOT next/font/google (no build-time fetch) */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Playfair+Display:wght@500;600;700&family=Lora:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/Vazirmatn-font-face.css"
          rel="stylesheet"
        />
        {/* Hero slider: mark motion as enabled BEFORE first paint so nothing
            flashes visible ahead of its animation turn (approved étude). */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{if(!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches))document.documentElement.classList.add("anim-on")}catch(e){document.documentElement.classList.add("anim-on")}',
          }}
        />
      </head>
      {/* suppressHydrationWarning: browser extensions (e.g. Grammarly) inject
          data-* attributes into <body> before React hydrates; ignore the diff. */}
      <body
        className="min-h-screen bg-bg text-slate-300 antialiased"
        suppressHydrationWarning
      >
        <LogoRestart />
        <ToastProvider>{children}</ToastProvider>
        {umamiEnabled ? (
          <Script
            src={`${settings?.umamiUrl}/script.js`}
            data-website-id={settings?.umamiSiteId ?? ""}
            strategy="afterInteractive"
          />
        ) : null}
      </body>
    </html>
  );
}
