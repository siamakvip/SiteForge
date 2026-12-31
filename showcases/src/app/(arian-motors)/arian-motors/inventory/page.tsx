import type { Metadata } from "next";
import { pageMetaMap } from "@/sites/arian-motors/content";
import { Inventory, SiteFooter, SiteNav } from "@/sites/arian-motors/components";

export const metadata: Metadata = pageMetaMap.inventory;

export default function InventoryPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 28px" }}>
          <p className="eyebrow">موجودی گالری آریان — به‌روزرسانی هفتگی</p>
          <h1>موجودی روی تخت‌ها</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            قیمت هر خودرو درج‌شده است و برگهٔ تست آن در گالری قابل مطالعه. دو خودرو را برای مقایسه
            انتخاب کنید؛ جدول هشت‌فیلدی کنار هم می‌آید.
          </p>
        </div>
        <section className="u-container" style={{ borderTop: "none", paddingBottom: 96 }}>
          <Inventory />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
