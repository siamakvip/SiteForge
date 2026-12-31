import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/raahedad/theme.css";

export const metadata: Metadata = {
  title: "راهِ داد — مؤسسهٔ حقوقی املاک و قراردادهای تجاری، تهران",
  description:
    "وکالت املاک و قراردادهای تجاری در تهران؛ جلسهٔ نخست با برآورد مکتوب هزینهٔ بستهٔ دعوی.",
};

export default function RaahedadLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <div className="s-rd">
          <a href="#rd-main" className="u-skip">
            پرش به محتوا
          </a>
          {children}
        </div>
      </body>
    </html>
  );
}
