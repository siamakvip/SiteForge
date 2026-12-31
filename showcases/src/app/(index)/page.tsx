import { SHOWCASES } from "@/lib/registry";
import { SiteIndex } from "@/sites/index-site";

export default function CatalogPage() {
  return <SiteIndex items={SHOWCASES} />;
}
