import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/lissan-ai/theme.css";

export const metadata: Metadata = {
  title: "Lissan AI — grounded answers over your own documents",
  description:
    "Lissan AI is a retrieval toolkit that answers from your documents with page-level citations, and refuses when retrieval fails.",
};

export default function LissanRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body>
        <div className="s-lissan">{children}</div>
      </body>
    </html>
  );
}
