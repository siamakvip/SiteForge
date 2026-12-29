import { PubNav } from "@/components/pub-nav";
import { SiteFooter } from "@/components/footer";

/**
 * Shared shell for the light public area (landing siblings): cream canvas,
 * floating nav, content, footer. Keeps every public page on one visual
 * identity while the app shell stays dark.
 */
export function PubShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="pub flex min-h-screen flex-col">
      <div className="hero-wrap" style={{ minHeight: 0 }}>
        <PubNav floating />
      </div>
      <main className="container flex-1 pb-16" style={{ width: "100%" }}>
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
