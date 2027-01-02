import type { Metadata } from "next";
import { pageMetaMap } from "@/sites/noor/content.en";
import { ProjectDetail, SiteFooter, SiteNav, type ProjectDetailData } from "@/sites/noor/components.en";

export const metadata: Metadata = pageMetaMap.khaneh;

const data: ProjectDetailData = {
  num: "01",
  name: "Darvazeh House",
  summary:
    "Full renovation of a 120-square-meter 1950s house with load-bearing brick walls; the view of the courtyard stays untouched.",
  story: [
    "The owner, a woman in her fifties, had grown up in this very house. Her only written request was a single sentence: “I want a room that sees the sun in the morning.” The south brick wall could not take a large opening, so instead of cutting into it we dropped the existing window openings down to the floor and rebuilt the sitting room as a floor-level, window-lined space.",
    "We did not touch the load-bearing walls; a light steel frame was slipped inside them so the arched brick edges survived. The old kitchen cabinets were coated in a water-based limewash paint, and the original brass handles were restored and re-fitted.",
    "The budget rose 9 percent mid-way, after we found damp in the north foundation. We announced it on day two in the weekly report — not on handover day.",
  ],
  lesson:
    "Project lesson: sometimes “opening the wall” is the worst answer. A window that runs to the floor gives light and a view without touching the structure.",
  specs: [
    ["Floor area", "120 m²"],
    ["Year of work", "2023"],
    ["Role", "Residential — full renovation"],
    ["Duration", "11 months"],
    ["Structure", "Load-bearing brick walls + light steel frame"],
    ["Room change", "The reception room became a floor-level sitting room"],
  ],
  gallery: [
    { src: "/img/noor/proj-darvazeh-1.webp", alt: "The brick facade of the house after renovation", caption: "South facade — the new floor-to-ceiling windows" },
    { src: "/img/noor/proj-darvazeh-2.webp", alt: "The sitting room with wooden furniture and natural light", caption: "Sitting room — the same old furniture, rearranged" },
    { src: "/img/noor/proj-darvazeh-3.webp", alt: "The kitchen with limewash paint and brass handles", caption: "Kitchen — the restored cabinetry" },
  ],
};

export default function KhanehDarvazehPage() {
  return (
    <>
      <SiteNav />
      <main>
        <ProjectDetail p={data} />
      </main>
      <SiteFooter />
    </>
  );
}
