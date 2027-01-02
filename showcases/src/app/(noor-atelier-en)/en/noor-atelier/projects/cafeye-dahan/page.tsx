import type { Metadata } from "next";
import { pageMetaMap } from "@/sites/noor/content.en";
import { ProjectDetail, SiteFooter, SiteNav, type ProjectDetailData } from "@/sites/noor/components.en";

export const metadata: Metadata = pageMetaMap.cafe;

const data: ProjectDetailData = {
  num: "02",
  name: "Cafe Dahan",
  summary:
    "A 45-square-meter cafe with an open kitchen; every piece of timber comes from two aged beams of the same building.",
  story: [
    "The cafe opened inside the aged steel beams of an old building, and the client had only two wishes: the sound of the coffee grinder should “get lost in the room,” and everyone should be able to watch how the coffee is made.",
    "For sound, we clad the ceiling with a wavy plaster absorber — it catches the noise and bounces light across the room. For the view of the kitchen, we raised the barista onto an 18-centimeter platform so the customer's eye clears the back counter instead of hitting a wall.",
    "The materials came from two places: cobble bricks reclaimed from the demolition of the same building for the entry floor, and the timber of the beams for the seating tables. Nothing had to come out of a warehouse.",
  ],
  lesson:
    "Project lesson: in a small space, height does the designing — not square meters. An 18-centimeter platform built a “second hall.”",
  specs: [
    ["Floor area", "45 m²"],
    ["Year of work", "2024"],
    ["Role", "Commercial — cafe"],
    ["Duration", "5 months"],
    ["Seating capacity", "28 seats + four standing spots"],
    ["Client-reported payback", "14 months"],
  ],
  gallery: [
    { src: "/img/noor/proj-cafe-1.webp", alt: "The cafe interior with a timber counter", caption: "Main hall — the counter, in timber from the old beams" },
    { src: "/img/noor/proj-cafe-2.webp", alt: "Timber and light details inside the cafe", caption: "Table detail — hand-planed edges" },
    { src: "/img/noor/proj-cafe-3.webp", alt: "The barista corner with the espresso machine", caption: "The barista on the 18-centimeter platform" },
  ],
};

export default function CafeyeDahanPage() {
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
