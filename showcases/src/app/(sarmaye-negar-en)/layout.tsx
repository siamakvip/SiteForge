import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/sarmaye-negar/theme.css";

export const metadata: Metadata = {
  title: "Sarmaye-negar",
  description: "An independent, fee-only investment advisor — we sell no products.",
};

export default function SarmayeNegarEnRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body>
        <div className="s-sar">{children}</div>
      </body>
    </html>
  );
}
