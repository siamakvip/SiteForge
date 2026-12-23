import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { Hero } from "./hero";
import { Features } from "./features";
import { Services } from "./services";
import { About } from "./about";
import { Gallery } from "./gallery";
import { Testimonials } from "./testimonials";
import { Pricing } from "./pricing";
import { Cta } from "./cta";
import { Contact } from "./contact";
import { Faq } from "./faq";
import { Stats } from "./stats";
import { BlogList } from "./blog-list";
import { ContentList } from "./content-list";
import { Text } from "./text";

function Render(type: SiteSpecSection["type"], section: SiteSpecSection, spec: SiteSpec) {
  switch (type) {
    case "hero": return <Hero section={section} spec={spec} />;
    case "features": return <Features section={section} spec={spec} />;
    case "services": return <Services section={section} spec={spec} />;
    case "about": return <About section={section} spec={spec} />;
    case "gallery": return <Gallery section={section} spec={spec} />;
    case "testimonials": return <Testimonials section={section} spec={spec} />;
    case "pricing": return <Pricing section={section} spec={spec} />;
    case "cta": return <Cta section={section} spec={spec} />;
    case "contact": return <Contact section={section} spec={spec} />;
    case "faq": return <Faq section={section} spec={spec} />;
    case "stats": return <Stats section={section} spec={spec} />;
    case "blog-list": return <BlogList section={section} spec={spec} />;
    case "content-list": return <ContentList section={section} spec={spec} />;
    case "text": return <Text section={section} spec={spec} />;
    default: return null;
  }
}

export function SectionRenderer({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  // Scroll-reveal wrapper (CSS-only; see ../motion.ts). The section's own
  // layout is untouched — the wrapper is a plain block.
  return (
    <div className="sf-rv">
      {Render(section.type, section, spec)}
    </div>
  );
}
