import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/avijeh/theme.css";
import "@/sites/avijeh/theme.alt.css";
import { CartProvider } from "@/sites/avijeh/components.en";

export const metadata: Metadata = {
  title: "Avijeh Clothing Atelier",
  description:
    "Twelve designs per season; fabric from Kashan, sewn in Tehran, transparent pricing with fabric and stitching broken out.",
};

export default function AvijehEnRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body>
        <div className="s-avijeh">
          <CartProvider>{children}</CartProvider>
        </div>
      </body>
    </html>
  );
}
