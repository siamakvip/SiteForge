import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { brand, listingDetails } from "@/sites/haft-aseman/content";
import { ListingDetail, SiteFooter, SiteNav } from "@/sites/haft-aseman/components";

const d = listingDetails["vilaye-elahieh"];

export const metadata: Metadata = pageMeta({
  site: brand.name,
  title: "ویلای دوبلکس الهیه",
  description:
    "ویلای ۳۸۰ متری پنج‌خوابه در الهیه؛ برگهٔ قیمت تفکیک‌شده، جدول مشخصات کامل و هماهنگی بازدید با کد پیگیری.",
  lang: "fa",
});

export default function VilayeElahiehPage() {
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
