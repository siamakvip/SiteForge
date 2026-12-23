import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import { getLocale } from "@/i18n";
import { getSystemSettings } from "@/modules/ai-gateway/config";
import { ToastProvider } from "@/components/ui/toast";

// Root layout reads cookies + the DB-driven Setting singleton, so every route
// renders dynamically.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "SiteForge — AI-native website builder",
  description:
    "Describe your site, confirm the AI plan, and ship a production-ready website.",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  const dir = locale === "fa" ? "rtl" : "ltr";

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
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Space+Grotesk:wght@500;600;700&family=Playfair+Display:wght@600;700;800&family=Lora:ital,wght@0,400;0,500;0,600;1,400&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/Vazirmatn-font-face.css"
          rel="stylesheet"
        />
      </head>
      {/* suppressHydrationWarning: browser extensions (e.g. Grammarly) inject
          data-* attributes into <body> before React hydrates; ignore the diff. */}
      <body
        className="min-h-screen bg-bg text-slate-300 antialiased"
        suppressHydrationWarning
      >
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
