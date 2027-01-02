/* content.en.ts — All copy and data of Noor Atelier, English tree.
 * Content lives only here; the EN JSX reads from this file.
 * Translated mirror of content.ts: same shapes, same numbers and prices (Latin digits),
 * Gregorian years, and every internal route prefixed with /en. */

export const tomanEn = (n: number) => n.toLocaleString("en-US") + " Toman";

export const brand = {
  name: "Noor Atelier",
  short: "Noor",
  tagline: "Restoring old houses and designing small spaces, in Tehran",
  since: 2017,
};

export const nav = [
  { href: "/en/noor-atelier/", label: "Home" },
  { href: "/en/noor-atelier/projects/", label: "Projects" },
  { href: "/en/noor-atelier/process/", label: "Process" },
  { href: "/en/noor-atelier/studio/", label: "Atelier" },
];

export const hero = {
  num: "09",
  title: ["We restore old houses", "with patience."],
  lead:
    "A five-person atelier near Darvazeh Dowlat. A cardboard model, two cups of coffee with the client, and in the end a house that resembles the people who live in it.",
  meta: ["From 2017 to today", "38 completed projects", "12 projects under way"],
  image: { src: "/img/noor/hero-atelier.webp", alt: "The atelier worktable with a cardboard model of a house" },
  caption: "Noor Atelier, Darvazeh Dowlat",
};

export type ProjectRow = {
  num: string;
  name: string;
  cat: "Residential" | "Commercial" | "Renovation";
  year: string;
  thumb: string;
  href?: string;
  summary: string;
};

export const projects: ProjectRow[] = [
  {
    num: "01",
    name: "Darvazeh House",
    cat: "Renovation",
    year: "2023",
    thumb: "/img/noor/proj-darvazeh-1.webp",
    href: "/en/noor-atelier/projects/khaneh-darvazeh/",
    summary:
      "Full renovation of a 120-square-meter 1950s house with load-bearing brick walls; the view of the courtyard stays untouched.",
  },
  {
    num: "02",
    name: "Cafe Dahan",
    cat: "Commercial",
    year: "2024",
    thumb: "/img/noor/proj-cafe-1.webp",
    href: "/en/noor-atelier/projects/cafeye-dahan/",
    summary:
      "A 45-square-meter cafe with an open kitchen; every piece of timber comes from two aged beams of the same building.",
  },
  {
    num: "03",
    name: "Sunlit Mehr Apartment",
    cat: "Residential",
    year: "2022",
    thumb: "/img/noor/proj-cafe-2.webp",
    summary:
      "An 85-square-meter flat on the fourth floor; the whole design grew around a single south-facing window.",
  },
  {
    num: "04",
    name: "Third Line Books",
    cat: "Commercial",
    year: "2021",
    thumb: "/img/noor/proj-darvazeh-2.webp",
    summary:
      "A paper warehouse turned bookstore, with movable shelving for poetry nights.",
  },
];

export const manifest = {
  quote:
    "Before we design, we listen: who drinks tea in this house, where the suitcases land, which window brings in the morning sun. A project starts from these, not from a mood board.",
  cite: "Maryam Noori, co-founder of Noor Atelier",
};

export const services = [
  {
    title: "Full renovation",
    text: "From structural assessment to handing over the keys. For houses that cannot be solved with a small repair.",
  },
  {
    title: "Interior design",
    text: "We make small spaces feel larger than their square meters, with custom furniture and calculated light.",
  },
  {
    title: "Spatial consultation",
    text: "Before you buy or sign a lease, assess the space ahead with us; one session, one report.",
  },
];

export const processSteps = [
  {
    num: "01",
    title: "Listening",
    text: "Two coffee sessions, no drawings. We ask what your mornings look like, where your guests sit, and what irritates you.",
  },
  {
    num: "02",
    title: "Survey",
    text: "Accurate measuring, photos, and notes. For old houses we also strip back the layers of plaster, so nothing surprises us later.",
  },
  {
    num: "03",
    title: "Model",
    text: "A 1:50 cardboard model on the meeting table. The client touches it with their hands and talks; this stage is understandable, not a vague render.",
  },
  {
    num: "04",
    title: "Build",
    text: "One steady master craftsman, a weekly report with photos, and our own weekly site visit. Instead of “nothing has happened,” you know exactly where the job stands.",
  },
  {
    num: "05",
    title: "Handover",
    text: "You receive a maintenance booklet: from how to clean the stone to where the soap-wrapped pipe behind the wall actually sits.",
  },
];

export const team = [
  { name: "Maryam Noori", role: "Co-founder, Architect", note: "M.Arch, Shahid Beheshti University; experience in restoring historic buildings." },
  { name: "Arash Diba", role: "Co-founder, Structures", note: "Civil engineer; specialized in assessing old brick houses." },
  { name: "Leila Foroutan", role: "Interior Design", note: "Runs the custom furniture and lighting commissions." },
  { name: "Soheil Rad", role: "Build", note: "Coordinates the master craftsmen and the weekly site schedule." },
  { name: "Negar Samimi", role: "Project Management", note: "Budget, scheduling, reporting; the most patient person in the atelier." },
];

export const contact = {
  address: "3rd floor, No. 9, Morad Dead End, Darvazeh Dowlat, Tehran",
  phone: "021-77542210",
  email: "studio@noh-atelier.ir",
  hours: "Saturday to Wednesday, 9:00–17:00",
  form: {
    kinds: ["Full renovation", "Interior design", "Spatial consultation", "Other"],
    budgets: ["Under 500 million Toman", "500 million to 2 billion Toman", "Above 2 billion Toman", "Not sure yet"],
  },
};

export const studioAwards = [
  "Restoration Merit Award — Tehran Interior Architects Association, 2023",
  "Cafe Dahan published in “Architecture & Building” magazine, issue 141, 2024",
];

export const pageMetaMap = {
  home: {
    title: "Noor Atelier — Renovation and small spaces, Tehran",
    description:
      "A five-person architecture atelier near Darvazeh Dowlat; restoring old houses and designing small interiors.",
  },
  projects: {
    title: "Projects — Noor Atelier",
    description: "The complete index of Noor Atelier projects: residential, commercial and renovation.",
  },
  khaneh: {
    title: "Darvazeh House — Noor Atelier",
    description: "The story of renovating a 120-square-meter brick house near Darvazeh Dowlat.",
  },
  cafe: {
    title: "Cafe Dahan — Noor Atelier",
    description: "The story of designing a 45-square-meter cafe with an open kitchen.",
  },
  process: {
    title: "Process — Noor Atelier",
    description: "Our five steps: listening, survey, model, build, handover.",
  },
  studio: {
    title: "Atelier — Noor Atelier",
    description: "The five-person team of Noor Atelier and how we work.",
  },
  contact: {
    title: "Contact — Noor Atelier",
    description: "New project brief form and contact details for Noor Atelier near Darvazeh Dowlat, Tehran.",
  },
} as const;
