import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { brand, listingDetails } from "@/sites/haft-aseman/content";
import { ListingDetail, SiteFooter, SiteNav } from "@/sites/haft-aseman/components";

const d = listingDetails["aparteman-saadatabad"];

export const metadata: Metadata = pageMeta({
  site: brand.name,
  title: "آپارتمان سعادت‌آباد، بلوک ۶",
  description:
    "آپارتمان ۱۶۵ متری سه‌خوابه در سعادت‌آباد؛ قیمت تفکیک‌شده، جدول مشخصات کامل و هماهنگی بازدید با کد پیگیری.",
  lang: "fa",
});

export default function ApartemanSaadatabadPage() {
  return (
    <>
      <SiteNav />
      <main>
        <ListingDetail d={d} />
      </main>
      <SiteFooter />
    </>
  );
}
