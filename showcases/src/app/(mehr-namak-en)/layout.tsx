import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/mehr-namak/theme.css";

export const metadata: Metadata = {
  title: "Mehr o Namak Restaurant",
  description:
    "The old Sarcheshmeh house and an eighteen-dish menu from grandma's notebook; a traditional-modern restaurant with two branches in Tehran.",
};

export default function MehrNamakEnRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body>
        <div className="s-mehrn">{children}</div>
      </body>
    </html>
  );
}
