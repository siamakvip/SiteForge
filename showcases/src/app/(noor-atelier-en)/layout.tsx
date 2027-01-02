import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/noor/theme.css";

export const metadata: Metadata = {
  title: "Noor Atelier",
  description: "Restoring old houses and designing small spaces in Tehran.",
};

export default function NoorEnRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body>
        <div className="s-noor">{children}</div>
      </body>
    </html>
  );
}
