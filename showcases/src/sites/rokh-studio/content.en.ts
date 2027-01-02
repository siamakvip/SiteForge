/* content.en.ts — English mirror of content.ts for Rokh Studio.
 * All user-visible copy lives here; the EN JSX reads from this file.
 * Numbers, prices and image paths are identical to the Persian tree, in Latin digits.
 * Studio method: the index — everything carries a number, meetings run 50 minutes,
 * every phase closes with a deliverable of a fixed length. */

export const brand = {
  name: "Rokh Studio",
  short: "Rokh",
  tagline: "Branding and digital product, index-first — Tehran",
  since: "2018",
  city: "Tehran",
};

export const nav = [
  { href: "/en/rokh-studio/", label: "Home" },
  { href: "/en/rokh-studio/work/", label: "Work Index" },
  { href: "/en/rokh-studio/studio/", label: "Studio" },
  { href: "/en/rokh-studio/services/", label: "Services" },
  { href: "/en/rokh-studio/journal/", label: "Journal" },
];

export const hero = {
  index: "RK",
  title: ["Branding and digital product,", "index-first."],
  lead:
    "A four-person studio off Karim Khan Street. Meetings run fifty minutes, every phase ends with a deliverable of a fixed length, and every project carries a number in the index.",
  meta: ["Karim Khan, Tehran", `Since ${brand.since}`, "10 projects in the index", "3 working phases"],
  toc: [
    { num: "01", label: "Work Index", href: "/en/rokh-studio/work/" },
    { num: "02", label: "The fifty-minute method", href: "/en/rokh-studio/studio/" },
    { num: "03", label: "Services and phases", href: "/en/rokh-studio/services/" },
    { num: "04", label: "Journal", href: "/en/rokh-studio/journal/" },
    { num: "05", label: "Contact", href: "/en/rokh-studio/contact/" },
  ],
};

export const manifest = {
  quote:
    "Brand design does not start with a promise; it starts with an index. Every decision made in a meeting gets a number, and that number is followed to the end of the project.",
  cite: "Roksar Maleki, co-founder of Rokh Studio",
};

/* ---------- work index ---------- */

export type WorkCat = "Identity" | "Product" | "Web";

export type WorkRow = {
  num: string;
  name: string;
  cat: WorkCat;
  year: string;
  cover: string;
  coverAlt: string;
  duration: string;
  scope: string[];
  summary: string;
};

export const workCoverSize = { w: 900, h: 675 };

export const work: WorkRow[] = [
  {
    num: "01",
    name: "Paper House",
    cat: "Identity",
    year: "2025",
    cover: "/img/rokh/work-cover-1.webp",
    coverAlt: "Cover of the Paper House project — redesigned mark and packaging for a stationery store",
    duration: "6 weeks",
    scope: ["Mark", "Packaging", "Shopfront sign"],
    summary:
      "Redesigned mark and packaging for a stationery store opening its second branch. The color system was built on two greens and a kraft paper to keep print costs under control on high-run items.",
  },
  {
    num: "02",
    name: "Waterline",
    cat: "Product",
    year: "2025",
    cover: "/img/rokh/work-cover-2.webp",
    coverAlt: "Cover of the Waterline project — water consumption dashboard for residential towers",
    duration: "10 weeks",
    scope: ["User research", "Interface design", "Design system"],
    summary:
      "A web dashboard for managing water consumption in residential towers; from wireframes of the usage tables to a forty-component design system handed over to the building's engineering team.",
  },
  {
    num: "03",
    name: "Muralist",
    cat: "Web",
    year: "2024",
    cover: "/img/rokh/work-cover-3.webp",
    coverAlt: "Cover of the Muralist project — a platform for commissioning wall paintings",
    duration: "8 weeks",
    scope: ["Information architecture", "Page design", "Build"],
    summary:
      "A platform for commissioning wall paintings; an index-style structure with graded portfolios and a three-step order form that lifted order completion in the first three months.",
  },
  {
    num: "04",
    name: "Tabestan",
    cat: "Identity",
    year: "2024",
    cover: "/img/rokh/work-cover-1.webp",
    coverAlt: "Cover of the Tabestan project — identity for an ice-cream chain",
    duration: "9 weeks",
    scope: ["Mark", "Packaging", "Branch decor"],
    summary:
      "Identity for an ice-cream chain with fourteen branches; a linear mark, type on a fixed scale, and a packaging pattern that repeats across cups, boxes and the shop window.",
  },
  {
    num: "05",
    name: "Route 9",
    cat: "Product",
    year: "2023",
    cover: "/img/rokh/work-cover-2.webp",
    coverAlt: "Cover of the Route 9 project — a freight fleet management system",
    duration: "12 weeks",
    scope: ["Dashboard redesign", "Driver mobile app"],
    summary:
      "A freight fleet management system; redesigned data tables and order-entry flow for full-time operators, plus a simplified mobile version for drivers.",
  },
  {
    num: "06",
    name: "Alborz Paving",
    cat: "Identity",
    year: "2023",
    cover: "/img/rokh/work-cover-3.webp",
    coverAlt: "Cover of the Alborz Paving project — mark and industrial catalogue",
    duration: "7 weeks",
    scope: ["Mark", "Catalogue", "Technical sheets"],
    summary:
      "Mark and industrial catalogue for a construction-materials manufacturer; a documentation system for completed projects with three-digit numbering that became the basis of the sales technical sheets.",
  },
  {
    num: "07",
    name: "Ivy",
    cat: "Web",
    year: "2022",
    cover: "/img/rokh/work-cover-1.webp",
    coverAlt: "Cover of the Ivy project — a shop for flower-arranging courses",
    duration: "6 weeks",
    scope: ["Site design", "Course page", "Student gallery"],
    summary:
      "A shop for flower-arranging courses; a single product page with a lesson-by-lesson structure and a student gallery that took the place of an 'about the school' page.",
  },
  {
    num: "08",
    name: "Mahour",
    cat: "Web",
    year: "2022",
    cover: "/img/rokh/work-cover-2.webp",
    coverAlt: "Cover of the Mahour project — a concert ticketing site",
    duration: "8 weeks",
    scope: ["Design", "Show calendar", "Artist pages"],
    summary:
      "A ticketing site for Persian classical (dastgah) music concerts; a performance calendar and artist pages with bilingual typography and a simple notation for instruments and modes.",
  },
  {
    num: "09",
    name: "Workshop 24",
    cat: "Product",
    year: "2021",
    cover: "/img/rokh/work-cover-3.webp",
    coverAlt: "Cover of the Workshop 24 project — car-repair shop management app",
    duration: "11 weeks",
    scope: ["Research", "App design", "Handover to dev team"],
    summary:
      "A car-repair shop management app with three user roles; the staff work screen was designed for a busy garage floor, and the manager's weekly report reads from the same data.",
  },
  {
    num: "10",
    name: "Breadworks",
    cat: "Identity",
    year: "2021",
    cover: "/img/rokh/work-cover-1.webp",
    coverAlt: "Cover of the Breadworks project — identity for a neighborhood bakery",
    duration: "4 weeks",
    scope: ["Mark", "Wall price list", "Bread packaging"],
    summary:
      "Identity for a neighborhood bakery with a single location; a mark, a wall price list and the bread-bag paper — the minimum a one-branch business actually uses.",
  },
];

export const workCats: Array<"All" | WorkCat> = ["All", "Identity", "Product", "Web"];

/* ---------- services: three phases ---------- */

export type Phase = {
  num: string;
  title: string;
  duration: string;
  price: string;
  intro: string;
  deliverables: string[];
};

export const phases: Phase[] = [
  {
    num: "01",
    title: "Discovery and strategy",
    duration: "3 to 4 weeks",
    price: "48 to 75 million Toman",
    intro:
      "Before any design, we put the business and its audience on paper. The phase opens with two fifty-minute meetings and closes with a document that every party signs off on.",
    deliverables: [
      "A 12-page strategy document",
      "Message positioning against three named competitors",
      "Message architecture for the homepage",
      "A 50-minute presentation meeting with numbered minutes",
    ],
  },
  {
    num: "02",
    title: "Identity and visual system",
    duration: "6 to 9 weeks",
    price: "90 to 160 million Toman",
    intro:
      "An identity you can actually build: every piece is delivered with dimensions, color and a named typeface — not a mood-board photo and the words 'brand feel'.",
    deliverables: [
      "The mark and its working variants",
      "Typographic scale and typeface selection",
      "Color palette with final print and screen values",
      "Grid system and rules for photography",
      "A 24-page brand book — the minimum that works",
      "A tidy, named file package at handover",
    ],
  },
  {
    num: "03",
    title: "Implementation and digital product",
    duration: "8 to 12 weeks",
    price: "120 to 260 million Toman",
    intro:
      "From Figma design to handover to the development team. Tokens, components and implementation rules are documented so the developer never has to guess.",
    deliverables: [
      "Website or product design in Figma",
      "A design system with color and type tokens",
      "Two rounds of build review on staging",
      "A handover document for the development team",
    ],
  },
];

/* Latin-digit Toman formatter for the English tree. */
export const tomanEn = (n: number) => n.toLocaleString("en-US") + " Toman";

/* ---------- studio ---------- */

export const studio = {
  wall: {
    src: "/img/rokh/studio-wall.webp",
    alt: "The Rokh Studio wall with printed project index pages and meeting numbers",
    w: 900,
    h: 514,
    caption: "The studio's west wall — every project's numbered output goes up here before handover.",
  },
  rules: [
    {
      num: "01",
      title: "Meetings run fifty minutes.",
      text: "Not sixty, not ninety. We wrap at minute fifty; whatever is left over goes into the next meeting's agenda.",
    },
    {
      num: "02",
      title: "Every meeting produces a written output.",
      text: "Minutes of at most one page, with every decision numbered. What the people in the room happen to remember is not the project record.",
    },
    {
      num: "03",
      title: "Each phase ends with a deliverable of fixed length.",
      text: "Strategy closes with a 12-page document, identity with a 24-page brand book. Anything beyond that is extra weight for both sides.",
    },
    {
      num: "04",
      title: "The price is stated before the second meeting.",
      text: "Each phase's range is in the contract from the start; the invoice is issued on delivery of that phase's output, not at the end of the project.",
    },
    {
      num: "05",
      title: "Reviews come in two rounds.",
      text: "Two structured feedback rounds per phase. Feedback that arrives outside these rounds is taken up in the next phase.",
    },
  ],
};

export const team = [
  {
    name: "Roksar Maleki",
    role: "Co-founder, brand strategy",
    note: "MA in brand management; before Rokh, six years on the product team of an e-commerce platform.",
  },
  {
    name: "Behnam Kiani",
    role: "Co-founder, identity design",
    note: "Graphic designer; owns the marks and the packaging. Keeper of the '24-page brand book' rule.",
  },
  {
    name: "Sepideh Rahbar",
    role: "Digital product design",
    note: "Design systems and UI; worked at two subscription software startups before Rokh.",
  },
  {
    name: "Arman Hedayat",
    role: "Web implementation",
    note: "Front-end; implements the tokens and reviews staging. Always the last person to close the meeting.",
  },
];

/* ---------- journal ---------- */

export type JournalEntry = {
  num: string;
  slug?: string;
  title: string;
  date: string;
  length: string;
  excerpt: string;
};

export const journal: JournalEntry[] = [
  {
    num: "07",
    slug: "yaddasht-07",
    title: "Why 80-page brand books fail",
    date: "May 2025",
    length: "940 words",
    excerpt:
      "A brand book is a reference, not a showpiece. We define the minimum that works and leave the rest to the project's day-to-day decisions.",
  },
  {
    num: "06",
    title: "We name the price before the second meeting",
    date: "December 2024",
    length: "520 words",
    excerpt:
      "After two meetings, a client should never still be guessing what the project will cost. The price range is a document, not a matter of taste in the room.",
  },
  {
    num: "05",
    title: "Four signs an identity will be redesigned within a year",
    date: "October 2024",
    length: "610 words",
    excerpt:
      "Identities that begin with a color trend end with the next one. We ask about these four signs in the very first meeting.",
  },
  {
    num: "04",
    title: "The fifty-minute meeting: a number learned from practice",
    date: "August 2024",
    length: "450 words",
    excerpt:
      "The last five minutes of every meeting are for writing decisions down; those five minutes save the whole project.",
  },
  {
    num: "03",
    title: "A quiet palette: two neutrals, one accent",
    date: "June 2024",
    length: "380 words",
    excerpt:
      "If the accent color covers more than five percent of the page, it is no longer an accent; the background is what was chosen wrong.",
  },
];

/* ---------- full text of Note 07 ---------- */

export const yaddasht07 = {
  meta: ["Note 07", "May 2025", "940 words", "Roksar Maleki"],
  lead:
    "Every few months a proposal lands on our desk with an '80-page brand book' written in as the project deliverable. The experience of our ten indexed projects says something else: the size of an identity document has nothing to do with the quality of the identity — it has to do with print costs and with how quickly people forget.",
  sections: [
    {
      num: "01",
      title: "Pages nobody uses",
      body: [
        "We open our brand books a while after handover to see what is actually being used. In a review of three older projects, out of eighty delivered pages, eleven to fourteen pages were still in use: the mark and its variants, the type scale, the palette with exact values, the grid and photo rules, and two or three applied examples. The rest either repeats those rules with different mockups or records temporary specs from delivery day.",
        "The trouble with unused pages is not only that they are dead weight. When half the document goes unread, the useful pages get lost in the pile too. Instead of consulting the reference, the team copies from the previous project, and the identity drifts a little further every month.",
      ],
    },
    {
      num: "02",
      title: "Rules without reasons",
      body: [
        "Thick brand books tend to include rules written to fill space, with no real decision behind them: 'the clear space around the mark is at least twice the height of the green bar'. The person who has to design a metro banner tomorrow can neither understand such a rule nor apply it — so they ignore it, and respect for the rest of the document goes the same way.",
        "In the index method, every rule must trace back to a decision made in a meeting and carry that meeting's number. A rule with no origin is removed from the document. This simple filter is what takes eighty pages down to twenty-four.",
      ],
    },
    {
      num: "03",
      title: "A living brand book or a shelf brand book",
      body: [
        "A document delivered once at the end of the project is out of date on day one. The product changes, the message shifts, a new typeface arrives. A fixed document does not read well against a moving business.",
        "Instead of one final document, we update the brand book in two review rounds and record every change on a single 'change log' page. The change log is page 24; when it fills up, the document needs a real rewrite, not an appendix.",
      ],
    },
    {
      num: "04",
      title: "The minimum: 24 pages",
      body: [
        "The brand book we deliver has twenty-four pages, each with a defined job: four pages for the mark and its variants, three for typography, three for color, two for grid and photography, six with applied examples, and six of technical appendices for the print shop and the development team. Any page proposed outside this list needs a functional reason; 'to make it more complete' is not one.",
      ],
    },
  ],
  pullquote:
    "A good brand book is a starting document, not a closing one; if nobody opens it after handover, the extra eighty pages were nothing but printing costs.",
  closing:
    "None of this means the identity gets easier; it means the document must be as big as its actual use. If you would like to test your current identity document against the 'pages in use' measure, our first fifty-minute meeting is free. Quote this note's number in the contact form and we will start from your own document.",
};

/* ---------- contact ---------- */

export const contact = {
  address: "Tehran, Karim Khan Zand St., Shahidi St., No. 18, Unit 4",
  phone: "021-88773025",
  email: "studio@rokh-studio.ir",
  hours: "Saturday to Wednesday, 10:00 to 18:00",
  note:
    "The first meeting runs fifty minutes and costs nothing. If you already have an identity file or a product map, send it before the meeting so the session can work through the file itself.",
  kinds: ["Visual identity", "Digital product", "Website", "Not sure yet"],
  budgets: [
    "Under 50 million Toman",
    "50 to 150 million Toman",
    "150 to 300 million Toman",
    "Over 300 million Toman",
  ],
};

/* ---------- metadata ---------- */

export const pageMetaMap = {
  home: {
    title: "Rokh Studio — branding and digital product, index-first, Tehran",
    description:
      "Rokh Studio: branding and digital product the index way — fifty-minute meetings and a deliverable of fixed length for every phase.",
  },
  work: {
    title: "Work Index — Rokh Studio",
    description: "The complete project index of Rokh Studio: identity, digital product and web — with number, field and year.",
  },
  studio: {
    title: "Studio — Rokh Studio",
    description: "The fifty-minute method of Rokh Studio and its four-person team in Karim Khan, Tehran.",
  },
  services: {
    title: "Services — Rokh Studio",
    description: "The three working phases of Rokh Studio, with exact deliverables, duration and price range for each phase.",
  },
  journal: {
    title: "Journal — Rokh Studio",
    description: "Numbered notes from Rokh Studio on branding and product design.",
  },
  article: {
    title: "Note 07 — Why 80-page brand books fail",
    description: "A brand book is a reference, not a showpiece; why the 24-page minimum works and eighty pages do not.",
  },
  contact: {
    title: "Contact — Rokh Studio",
    description: "The new-project form and contact details for Rokh Studio in Karim Khan, Tehran.",
  },
} as const;
