/* Alt-locale trees of the showcase sites (0.20.0) — every demo is bilingual.
 *
 * For each site in registry.ts the native tree stays at its original path
 * ("/<id>/…"); the translated tree lives under the opposite-locale prefix:
 * fa sites → "/en/<id>/…", en sites → "/fa/<id>/…". Route files live in a
 * sibling route group "src/app/(<id>-en)" or "(<id>-fa)" so each tree keeps
 * its own root layout (html lang/dir) while sharing theme.css and assets.
 *
 * This file is the single source of truth for the alt trees — qa.mjs,
 * shoot.mjs, relocate.mjs and gen-sf-content.mjs parse it by regex, so keep
 * the literal shape: one object per site with altId/lang/pages/hero/shots.
 */

export type AltTree = {
  /** Site id from registry.ts (same id, translated tree). */
  altId: string;
  /** Language of the translated tree. */
  lang: "fa" | "en";
  dir: "rtl" | "ltr";
  /** All routes of the translated tree (no trailing slash). */
  pages: string[];
  /** Route considered the "hero" page for screenshots. */
  hero: string;
  /** Two more pages worth screenshotting. */
  shots: string[];
};

export const ALT_TREES: AltTree[] = [
  {
    altId: "noor-atelier",
    lang: "en",
    dir: "ltr",
    pages: ["/en/noor-atelier", "/en/noor-atelier/projects", "/en/noor-atelier/projects/khaneh-darvazeh", "/en/noor-atelier/projects/cafeye-dahan", "/en/noor-atelier/process", "/en/noor-atelier/studio", "/en/noor-atelier/contact"],
    hero: "/en/noor-atelier",
    shots: ["/en/noor-atelier/projects", "/en/noor-atelier/projects/khaneh-darvazeh"],
  },
  {
    altId: "haft-aseman",
    lang: "en",
    dir: "ltr",
    pages: ["/en/haft-aseman", "/en/haft-aseman/listings", "/en/haft-aseman/listings/vilaye-elahieh", "/en/haft-aseman/listings/aparteman-saadatabad", "/en/haft-aseman/khadamat", "/en/haft-aseman/rahnama", "/en/haft-aseman/about", "/en/haft-aseman/contact"],
    hero: "/en/haft-aseman",
    shots: ["/en/haft-aseman/listings", "/en/haft-aseman/listings/vilaye-elahieh"],
  },
  {
    altId: "kajestan",
    lang: "en",
    dir: "ltr",
    pages: ["/en/kajestan", "/en/kajestan/rooms", "/en/kajestan/rooms/otagh-atr", "/en/kajestan/rooms/otagh-dorrahe-baran", "/en/kajestan/amenities", "/en/kajestan/gallery", "/en/kajestan/reserve", "/en/kajestan/contact"],
    hero: "/en/kajestan",
    shots: ["/en/kajestan/rooms", "/en/kajestan/reserve"],
  },
  {
    altId: "mehr-namak",
    lang: "en",
    dir: "ltr",
    pages: ["/en/mehr-namak", "/en/mehr-namak/menu", "/en/mehr-namak/menu/kabab-torsh", "/en/mehr-namak/menu/desser-zafarani", "/en/mehr-namak/reserve", "/en/mehr-namak/branches", "/en/mehr-namak/story", "/en/mehr-namak/contact"],
    hero: "/en/mehr-namak",
    shots: ["/en/mehr-namak/menu", "/en/mehr-namak/reserve"],
  },
  {
    altId: "avijeh",
    lang: "en",
    dir: "ltr",
    pages: ["/en/avijeh", "/en/avijeh/shop", "/en/avijeh/shop/palta-pashmi", "/en/avijeh/shop/pirahan-katan", "/en/avijeh/cart", "/en/avijeh/checkout", "/en/avijeh/brand", "/en/avijeh/contact"],
    hero: "/en/avijeh",
    shots: ["/en/avijeh/shop", "/en/avijeh/cart"],
  },
  {
    altId: "zarrineh",
    lang: "en",
    dir: "ltr",
    pages: ["/en/zarrineh", "/en/zarrineh/collections", "/en/zarrineh/collections/marvasi-1404", "/en/zarrineh/shop/products/ring-ava", "/en/zarrineh/shop/products/gholabai-shab", "/en/zarrineh/atelier", "/en/zarrineh/services", "/en/zarrineh/contact"],
    hero: "/en/zarrineh",
    shots: ["/en/zarrineh/collections", "/en/zarrineh/shop/products/ring-ava"],
  },
  {
    altId: "arian-motors",
    lang: "en",
    dir: "ltr",
    pages: ["/en/arian-motors", "/en/arian-motors/inventory", "/en/arian-motors/inventory/peugeot-208-gt", "/en/arian-motors/inventory/kia-sportage", "/en/arian-motors/khadamat", "/en/arian-motors/trade", "/en/arian-motors/about", "/en/arian-motors/contact"],
    hero: "/en/arian-motors",
    shots: ["/en/arian-motors/inventory", "/en/arian-motors/inventory/peugeot-208-gt"],
  },
  {
    altId: "tandarost",
    lang: "en",
    dir: "ltr",
    pages: ["/en/tandarost", "/en/tandarost/services", "/en/tandarost/services/checkup-salaneh", "/en/tandarost/services/post-daramad", "/en/tandarost/doctors", "/en/tandarost/nobat", "/en/tandarost/faq-tarife", "/en/tandarost/about", "/en/tandarost/contact"],
    hero: "/en/tandarost",
    shots: ["/en/tandarost/nobat", "/en/tandarost/services"],
  },
  {
    altId: "harakaat",
    lang: "en",
    dir: "ltr",
    pages: ["/en/harakaat", "/en/harakaat/classes", "/en/harakaat/classes/strength-45", "/en/harakaat/classes/mobility-flow", "/en/harakaat/coaches", "/en/harakaat/schedule", "/en/harakaat/plans", "/en/harakaat/contact"],
    hero: "/en/harakaat",
    shots: ["/en/harakaat/schedule", "/en/harakaat/classes/strength-45"],
  },
  {
    altId: "sarmaye-negar",
    lang: "en",
    dir: "ltr",
    pages: ["/en/sarmaye-negar", "/en/sarmaye-negar/khadamat", "/en/sarmaye-negar/didgahha", "/en/sarmaye-negar/didgahha/tahlil-no-14", "/en/sarmaye-negar/didgahha/tahlil-no-13", "/en/sarmaye-negar/mohasebe", "/en/sarmaye-negar/team", "/en/sarmaye-negar/about", "/en/sarmaye-negar/contact"],
    hero: "/en/sarmaye-negar",
    shots: ["/en/sarmaye-negar/mohasebe", "/en/sarmaye-negar/khadamat"],
  },
  {
    altId: "taskban",
    lang: "en",
    dir: "ltr",
    pages: ["/en/taskban", "/en/taskban/features", "/en/taskban/pricing", "/en/taskban/rahnama", "/en/taskban/sabtenam", "/en/taskban/moshtarian", "/en/taskban/blog", "/en/taskban/contact"],
    hero: "/en/taskban",
    shots: ["/en/taskban/pricing", "/en/taskban/features"],
  },
  {
    altId: "lissan-ai",
    lang: "fa",
    dir: "rtl",
    pages: ["/fa/lissan-ai", "/fa/lissan-ai/product", "/fa/lissan-ai/docs", "/fa/lissan-ai/pricing", "/fa/lissan-ai/playground", "/fa/lissan-ai/about", "/fa/lissan-ai/contact"],
    hero: "/fa/lissan-ai",
    shots: ["/fa/lissan-ai/playground", "/fa/lissan-ai/docs"],
  },
  {
    altId: "par-agency",
    lang: "en",
    dir: "ltr",
    pages: ["/en/par-agency", "/en/par-agency/services", "/en/par-agency/work", "/en/par-agency/work/camp-narenj", "/en/par-agency/work/camp-ketab", "/en/par-agency/studio", "/en/par-agency/brief", "/en/par-agency/contact"],
    hero: "/en/par-agency",
    shots: ["/en/par-agency/work", "/en/par-agency/brief"],
  },
  {
    altId: "rokh-studio",
    lang: "en",
    dir: "ltr",
    pages: ["/en/rokh-studio", "/en/rokh-studio/work", "/en/rokh-studio/studio", "/en/rokh-studio/services", "/en/rokh-studio/journal", "/en/rokh-studio/journal/yaddasht-07", "/en/rokh-studio/contact"],
    hero: "/en/rokh-studio",
    shots: ["/en/rokh-studio/work", "/en/rokh-studio/studio"],
  },
  {
    altId: "ravand-academy",
    lang: "en",
    dir: "ltr",
    pages: ["/en/ravand-academy", "/en/ravand-academy/courses", "/en/ravand-academy/courses/dade-bazargani", "/en/ravand-academy/courses/mahsul-metrik", "/en/ravand-academy/ostadanha", "/en/ravand-academy/ravesh", "/en/ravand-academy/faq", "/en/ravand-academy/contact"],
    hero: "/en/ravand-academy",
    shots: ["/en/ravand-academy/courses", "/en/ravand-academy/courses/dade-bazargani"],
  },
  {
    altId: "afaq-university",
    lang: "en",
    dir: "ltr",
    pages: ["/en/afaq-university", "/en/afaq-university/faculties", "/en/afaq-university/faculties/mohandesih", "/en/afaq-university/faculties/honar", "/en/afaq-university/ghabul", "/en/afaq-university/pajohesh", "/en/afaq-university/akhbar", "/en/afaq-university/pardis", "/en/afaq-university/contact"],
    hero: "/en/afaq-university",
    shots: ["/en/afaq-university/ghabul", "/en/afaq-university/faculties/mohandesih"],
  },
  {
    altId: "sabalan-industry",
    lang: "en",
    dir: "ltr",
    pages: ["/en/sabalan-industry", "/en/sabalan-industry/products", "/en/sabalan-industry/products/mashin-bastebandi-rotary", "/en/sabalan-industry/products/nam-naghaleh-modular", "/en/sabalan-industry/tavanmandi", "/en/sabalan-industry/projects", "/en/sabalan-industry/about", "/en/sabalan-industry/contact"],
    hero: "/en/sabalan-industry",
    shots: ["/en/sabalan-industry/products", "/en/sabalan-industry/tavanmandi"],
  },
  {
    altId: "raahedad",
    lang: "en",
    dir: "ltr",
    pages: ["/en/raahedad", "/en/raahedad/hozh-ha", "/en/raahedad/hozh/amlak", "/en/raahedad/hozh/tejarib", "/en/raahedad/vokala", "/en/raahedad/maqalat", "/en/raahedad/maqalat/maghale-hoquq-ejare", "/en/raahedad/moshavere"],
    hero: "/en/raahedad",
    shots: ["/en/raahedad/hozh-ha", "/en/raahedad/moshavere"],
  },
  {
    altId: "reshteh-conf",
    lang: "en",
    dir: "ltr",
    pages: ["/en/reshteh-conf", "/en/reshteh-conf/schedule", "/en/reshteh-conf/sessions/jalase-ai-sakhtafzar", "/en/reshteh-conf/sessions/jalase-bord-sabz", "/en/reshteh-conf/speakers", "/en/reshteh-conf/mahal", "/en/reshteh-conf/ticket", "/en/reshteh-conf/contact"],
    hero: "/en/reshteh-conf",
    shots: ["/en/reshteh-conf/schedule", "/en/reshteh-conf/ticket"],
  },
  {
    altId: "nazari",
    lang: "fa",
    dir: "rtl",
    pages: ["/fa/nazari", "/fa/nazari/series", "/fa/nazari/series/salt-roads", "/fa/nazari/series/night-ferries", "/fa/nazari/about", "/fa/nazari/prints", "/fa/nazari/contact"],
    hero: "/fa/nazari",
    shots: ["/fa/nazari/series", "/fa/nazari/series/salt-roads"],
  },
];

/** Alt tree of one site; null when the site has no translated tree (yet). */
export function altTreeOf(id: string): AltTree | null {
  return ALT_TREES.find((t) => t.altId === id) ?? null;
}
