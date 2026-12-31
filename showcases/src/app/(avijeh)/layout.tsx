import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/avijeh/theme.css";
import { CartProvider } from "@/sites/avijeh/components";

export const metadata: Metadata = {
  title: "آتلیهٔ پوشاک آویژه",
  description: "دوازده طرح در هر فصل؛ پارچه از کاشان، دوخت در تهران، قیمت شفاف با تفکیک پارچه و دوخت.",
};

export default function AvijehRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <div className="s-avijeh">
          <CartProvider>{children}</CartProvider>
        </div>
      </body>
    </html>
  );
}
