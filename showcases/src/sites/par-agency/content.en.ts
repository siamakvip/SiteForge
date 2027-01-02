/* content.en.ts — all copy and data for Par Creative Agency (English tree).
 * Content lives only here; the EN JSX reads from this file. Voice: plain, poster-like, dry humour.
 * Numbers are identical to the Persian tree, in Latin digits; Jalali years are given as Gregorian. */

import { pageMeta } from "@/lib/seo";

export const brand = {
  name: "Par Creative Agency",
  short: "Par",
  tagline: "Two-week campaigns, one idea, executed everywhere",
  since: 2019,
};

export const nav = [
  { href: "/en/par-agency/", label: "Home" },
  { href: "/en/par-agency/services/", label: "Services" },
  { href: "/en/par-agency/work/", label: "Work" },
  { href: "/en/par-agency/studio/", label: "Studio" },
  { href: "/en/par-agency/contact/", label: "Contact" },
];

/* ---------- hero ---------- */

export const hero = {
  kicker: "Par Creative Agency — Tehran, since 2019",
  title: {
    line1: "One idea,",
    line2Pre: "executed ",
    line2Accent: "everywhere",
    line2Post: ".",
  },
  lead:
    "Par is a nine-person agency. Every campaign starts from a single idea and reaches billboards, radio, shop windows and Instagram in fourteen days. We say no to crowded briefs too — politely, but firmly.",
  stats: [
    { value: "26", label: "campaigns run since 2019" },
    { value: "9", label: "people, two rooms off Karim Khan" },
    { value: "11", label: "briefs we have turned down" },
  ],
  cta: [
    { href: "/en/par-agency/work/", label: "See the work", solid: true },
    { href: "/en/par-agency/brief/", label: "The brief form", solid: false },
  ],
};

/* ---------- work ---------- */

export type WorkCat = "Food" | "Fintech" | "Culture";

export type Work = {
  num: string;
  name: string;
  client: string;
  cat: WorkCat;
  year: string;
  img: string;
  imgW: number;
  imgH: number;
  href?: string;
  summary: string;
  featured?: boolean;
};

export const works: Work[] = [
  {
    num: "01",
    name: "With the Pulp",
    client: "Narenj Beverage",
    cat: "Food",
    year: "2024",
    img: "/img/par/cover-narenj.webp",
    imgW: 900,
    imgH: 675,
    href: "/en/par-agency/work/camp-narenj/",
    summary: "One honest sentence on a billboard and a label: pulp-free is a lie — we keep the pulp.",
    featured: true,
  },
  {
    num: "02",
    name: "To Be Continued",
    client: "Hasht Publishing",
    cat: "Culture",
    year: "2024",
    img: "/img/par/cover-ketab.webp",
    imgW: 900,
    imgH: 675,
    href: "/en/par-agency/work/camp-ketab/",
    summary: "Posters that print only the first sentence of the novel; the rest of it is the book.",
    featured: true,
  },
  {
    num: "03",
    name: "Right Now",
    client: "Tapesh Pay",
    cat: "Fintech",
    year: "2023",
    img: "/img/par/campaign-billboard.webp",
    imgW: 900,
    imgH: 514,
    summary: "Giant receipts on billboards; money that lands the moment it is sent.",
  },
  {
    num: "04",
    name: "The Smell of Bread",
    client: "Sahar Grain Bakery",
    cat: "Food",
    year: "2023",
    img: "/img/par/print-detail.webp",
    imgW: 900,
    imgH: 675,
    summary: "A wordless billboard: nothing but a photo of bread and one line of address.",
  },
  {
    num: "05",
    name: "A Few Hundred Toman",
    client: "Sabz Fund Investment Platform",
    cat: "Fintech",
    year: "2022",
    img: "/img/par/studio-desk.webp",
    imgW: 900,
    imgH: 675,
    summary: "We turned everyday prices into fund shares; posters built on back-of-the-envelope math.",
  },
  {
    num: "06",
    name: "Half a Ticket",
    client: "Pelak 27 Theatre",
    cat: "Culture",
    year: "2022",
    img: "/img/par/print-detail.webp",
    imgW: 900,
    imgH: 675,
    summary: "A half-printed poster: half in the city, half in the lobby; the audience pairs the two.",
  },
  {
    num: "07",
    name: "The First Three Hours",
    client: "Derakhshan Roastery",
    cat: "Food",
    year: "2021",
    img: "/img/par/cover-narenj.webp",
    imgW: 900,
    imgH: 675,
    summary:
      "Digital screens switched on only from 6 to 9 in the morning; the three hours when coffee means something.",
  },
];

export const marqueeNames = works.map((w) => w.name);

/* ---------- services ---------- */

export const services = [
  {
    title: "The 360 Campaign",
    text: "From the brief session to billboards, radio and stories; one single idea, fourteen days of production, a fixed budget and a weekly report with numbers in it.",
  },
  {
    title: "Campaign Identity",
    text: "A name, a signature line and a visual language for a product launch; something that still sits on the packaging and the shop window after the two weeks are over.",
  },
  {
    title: "Print & Out-of-Home",
    text: "Posters, billboards, shop windows and metro stations. Files are press-ready, and before anything runs they are proofed on real paper with our partner print shop.",
  },
  {
    title: "Campaign Content",
    text: "Social copy and imagery for the campaign window only: a three-week content calendar serving that one idea, not the endless treadmill of monthly posts.",
  },
];

export const steps = [
  {
    title: "The Brief",
    text: "An hour of talk around the table, no slides. We ask who the product is actually sold to, where the competitor sits on the shelf, and what we must not touch.",
  },
  {
    title: "Three Ideas, One",
    text: "Three short ideas come to the table; one is picked and the rest walk away. We do not warehouse spare ideas.",
  },
  {
    title: "Build",
    text: "Fourteen days of making: copy, photography, typesetting, test prints. Every Wednesday a report arrives with numbers, not adjectives.",
  },
  {
    title: "Launch",
    text: "Install, publish, broadcast. We go to the installation ourselves and send you a photo of the first billboard the same day.",
  },
  {
    title: "Wrap",
    text: "One feedback session and one page of numbers. Then the team moves on to the next brief; the story of this campaign is over.",
  },
];

export const refusals = [
  "The three-sided campaign: three brands, three ideas, one budget.",
  "A forty-page brief with twelve campaign objectives.",
  "Our idea is ready; you just execute it.",
];

/* ---------- manifest ---------- */

export const manifest = {
  quote: "Saying no to a crowded brief is a skill in its own right; we practice it every Thursday.",
  cite: "Kaveh Samani, co-founder of Par",
};

/* ---------- case studies ---------- */

export type CaseStat = { value: string; label: string };

export type CasePhoto = { src: string; alt: string; w: number; h: number; caption: string };

export type CaseStudy = {
  campaign: string;
  client: string;
  sector: string;
  year: string;
  summary: string;
  cover: CasePhoto;
  specs: Array<[string, string]>;
  issue: string[];
  idea: string[];
  execution: string[];
  stats: CaseStat[];
  gallery: CasePhoto[];
};

/* The Narenj Campaign — narenj means bitter orange; the gloss is kept in the case-study body. */

export const caseNarenj: CaseStudy = {
  campaign: "With the Pulp",
  client: "Narenj Beverage",
  sector: "Food & beverage",
  year: "2024",
  summary:
    "A two-week campaign for a citrus-drink brand holding three percent shelf share; one honest sentence, 12 billboards and a temporary label on eighty thousand bottles.",
  cover: {
    src: "/img/par/cover-narenj.webp",
    alt: "Cover of the With the Pulp campaign: a glass of orange drink with pulp on a solid background",
    w: 900,
    h: 675,
    caption: "Campaign cover — one glass, one sentence",
  },
  specs: [
    ["Client", "Narenj Beverage"],
    ["Sector", "Food & beverage"],
    ["Year", "2024"],
    ["Duration", "Two weeks to build + two weeks on air"],
    ["Channels", "Billboards, metro, labels, social media"],
    ["Par team", "5 people"],
  ],
  issue: [
    "Narenj — the name means bitter orange — is a small citrus-drink brand with roughly three percent shelf share and two years of flat sales. Two big rivals pressed in every season with loud colour schemes and big-claim lines, and Narenj's softly coloured bottle vanished right between them.",
    "The brand's previous consultant had proposed “a familiar face as the signature”; the budget would not allow it, and we did not push for that idea either. The brief session ended with a single question: if only one sentence is going to stay on the city's walls, which sentence should it be?",
  ],
  idea: [
    "One sentence: “Pulp-free is a lie — we keep the pulp.” The campaign built everything on that honesty: no numbers, no promises, no smiling stock photo. The pulp that juice ads usually strain out of the glass became the subject of the whole campaign.",
    "The billboard carried one solid-colour glass and that sentence. The metro poster was coarse orange pulp, close up. The temporary label on the bottles completed the sentence, so the shopper standing at the shelf got the same experience.",
  ],
  execution: [
    "12 billboards in Tehran and Karaj, 60 posters in the metro stations of Lines 1 and 2, a temporary label on 80,000 bottles of the season, and three 15-second films containing nothing but the glass and the text; no advertising music on them either.",
    "The labels were printed overnight in two shifts at our partner print shop to hold the timeline. The photo of the first billboard went out on the morning of day eleven, from Valiasr Square.",
  ],
  stats: [
    { value: "11%", label: "sales growth in the two months after the campaign, on a fixed budget" },
    { value: "41%", label: "recall of the sentence in an independent survey of 320 people" },
    { value: "80,000", label: "temporary labels on the season's bottles" },
  ],
  gallery: [
    {
      src: "/img/par/cover-narenj.webp",
      alt: "Cover of the With the Pulp campaign with one solid-colour glass and the campaign sentence",
      w: 900,
      h: 675,
      caption: "Campaign cover — one glass, one sentence",
    },
    {
      src: "/img/par/campaign-billboard.webp",
      alt: "A With the Pulp campaign billboard at a city square",
      w: 900,
      h: 514,
      caption: "One of the 12 billboards; the same composition across the whole city",
    },
    {
      src: "/img/par/print-detail.webp",
      alt: "Print detail of the temporary labels on Narenj bottles",
      w: 900,
      h: 675,
      caption: "Label printing — the night shift at the print shop",
    },
  ],
};

/* The Book Campaign — the poster prints only the first sentence of the novel. */

export const caseKetab: CaseStudy = {
  campaign: "To Be Continued",
  client: "Hasht Publishing",
  sector: "Culture & publishing",
  year: "2024",
  summary:
    "A three-week campaign for an independent publisher on a small budget; posters that print only the first sentence of the novel and write “to be continued” underneath.",
  cover: {
    src: "/img/par/cover-ketab.webp",
    alt: "Cover of the To Be Continued campaign: the large typeset first sentence of a novel on a light background",
    w: 900,
    h: 675,
    caption: "Campaign cover — only the first sentence",
  },
  specs: [
    ["Client", "Hasht Publishing"],
    ["Sector", "Culture & publishing"],
    ["Year", "2024"],
    ["Duration", "Three weeks"],
    ["Channels", "Metro, radio, bookshop windows, social media"],
    ["Par team", "4 people"],
  ],
  issue: [
    "Hasht Publishing keeps a serious literary list, and sales had dropped nine percent in the three months leading into autumn. The young reader's hour now goes to podcasts and video, and a book billboard is usually either a slogan or a copy of the cover; either way, it gets lost in the city.",
    "The campaign budget was so small that a single prime billboard would have swallowed it. The brief session closed on one rule: the money should buy many small views, not one big view.",
  ],
  idea: [
    "The posters do not copy the cover; they print only the first sentence of three novels and write one word underneath: “continued.” The first sentence is the hook, and everything after it is the book itself.",
    "The same sentences were read on the radio and carried on into bookshop windows: one new sentence each week, same format, same typesetting.",
  ],
  execution: [
    "28 posters in Tehran metro stations, four 20-second radio spots that read nothing but the sentence, shop windows at 12 partner bookshops, and a “First Sentence” page that published the next sentence every night at 21:00.",
    "The entire campaign ran without a single photograph; typesetting and paper only. The layouts were ready in two days, and twelve days later they were up on the metro walls.",
  ],
  stats: [
    { value: "22%", label: "sales growth of the three target novels in the campaign month" },
    { value: "19,400", label: "visits to the “First Sentence” page over three weeks" },
    { value: "12", label: "bookshops that kept the window up an extra month" },
  ],
  gallery: [
    {
      src: "/img/par/cover-ketab.webp",
      alt: "Cover of the To Be Continued campaign with large typesetting",
      w: 900,
      h: 675,
      caption: "Campaign cover — only the first sentence",
    },
    {
      src: "/img/par/print-detail.webp",
      alt: "A To Be Continued campaign poster in a Tehran metro station",
      w: 900,
      h: 675,
      caption: "The fixed poster format; a new sentence every week",
    },
    {
      src: "/img/par/studio-desk.webp",
      alt: "The campaign typesetting on the studio work table",
      w: 900,
      h: 675,
      caption: "Typesetting — the right-hand room off Karim Khan",
    },
  ],
};

/* ---------- studio ---------- */

export const studio = {
  lead:
    "Nine people, two rooms off Karim Khan, one rule: no idea leaves the table without a name on it. Our meetings run thirty minutes, and we keep none of the corporate potted plants.",
  image: {
    src: "/img/par/studio-desk.webp",
    alt: "The Par studio work table with poster layouts and typesetting tools",
    w: 900,
    h: 675,
  },
  caption: "The big room, Karim Khan — the production table and the typesetting wall",
  rules: [
    {
      title: "One idea",
      text: "Three decent ideas instead of one single idea is a compromise. We do not compromise; we choose.",
    },
    {
      title: "One sentence",
      text: "The campaign sentence stays identical on the billboard, the radio and the label; variety is clarity paid for.",
    },
    {
      title: "Numbers, not adjectives",
      text: "Reports are written with numbers. “It went great” is not a report.",
    },
  ],
  note:
    "Since 2019, 26 campaigns have come out of these two rooms and we have said no to 11 briefs — mostly because they wanted three projects bundled into one.",
};

export const team = [
  {
    name: "Kaveh Samani",
    role: "Co-founder, strategy",
    note: "Spent eight years in the advertising departments of two consumer brands; drove the pointless meetings out and invented the one-page brief form.",
  },
  {
    name: "Mina Ghazi",
    role: "Co-founder, campaign copy",
    note: "Writes the campaign sentences; “To Be Continued” came off her desk. Without the first two coffees, she says nothing true.",
  },
  {
    name: "Babak Samadi",
    role: "Art director",
    note: "A typesetter with a newspaper past; wants every campaign to finish in one typeface, and usually gets it.",
  },
  {
    name: "Roya Amini",
    role: "Poster & label designer",
    note: "The guardian of the grid; every layout that leaves her hands has four measured margins.",
  },
  {
    name: "Farhad Jalali",
    role: "Photography & film",
    note: "A tireless photographer; he builds the campaign lighting in our own warehouse, not a rented studio.",
  },
  {
    name: "Negin Sotoudeh",
    role: "Projects & budgets",
    note: "Closes the timelines and says no to extra meetings; the most patient and the driest person on the team.",
  },
  {
    name: "Arman Maleki",
    role: "Digital & reporting",
    note: "Runs the campaign content calendar and the numbers page; trusts a simple line chart, not “engagement” statistics.",
  },
  {
    name: "Parisa Hekmat",
    role: "Media & space buying",
    note: "Buys urban space and radio; allied with the print shops, and her phone is always on.",
  },
  {
    name: "Davoud Rahnama",
    role: "Out-of-home installation",
    note: "Supervises installation; he takes the photo of each campaign's first billboard himself and sends it the same day.",
  },
];

/* ---------- brief form ---------- */

export const tomanEn = (n: number) => n.toLocaleString("en-US") + " Toman";

export const brief = {
  lead:
    "Our form is one page, not forty. Fill it in and you will have an answer within 48 working hours — a no or a yes, both stated plainly.",
  fields: ["Food & beverage", "Fintech", "Culture & the arts", "Other"],
  budgets: [
    `Under ${tomanEn(300_000_000)}`,
    `${tomanEn(300_000_000)} – ${tomanEn(800_000_000)}`,
    `Above ${tomanEn(800_000_000)}`,
    "Not sure yet",
  ],
  timelines: ["This month", "Within three months", "Within six months", "Exploring ideas only"],
  afterSend: [
    "You will get an answer within 48 working hours; a no is a complete answer too.",
    "If it is a yes, we set up the one-hour brief session; no slides and no charge.",
    "After the session, three short ideas land on your table within five working days.",
  ],
  asideNote: "If you are not sure which field you fall into, just pick “Other”; we will ask.",
};

/* ---------- contact ---------- */

export const contact = {
  lead: "For a project, the brief form is faster than the phone. For everything else, this page.",
  address: "No. 4, 2nd floor, Niloufar Alley, North Kharadmand St., Karim Khan Zand Ave., Tehran",
  phone: "021-88624309",
  phoneTel: "02188624309",
  email: "hi@paragency.ir",
  hours: "Saturday to Wednesday, 9:00–18:00; Thursdays for installations only.",
  shipping: "Same address; ring the second-floor bell and say the parcel is for Par.",
  before:
    "If you have a project, fill in the brief form; one page, seven fields. We do understand a three-minute voice message, but the form answers faster.",
  media:
    "For space buying and media partnerships, put “Space” in the email subject line; it will reach Parisa.",
};

/* ---------- metadata ---------- */

export const pageMetaMap = {
  home: pageMeta({
    site: "Par Creative Agency",
    title: "Two-week campaigns, one idea, executed everywhere",
    description:
      "A nine-person creative agency in Tehran; every campaign starts from a single idea and reaches billboards, radio and social media in fourteen days.",
    lang: "en",
  }),
  services: pageMeta({
    site: "Par Creative Agency",
    title: "Services & process",
    description:
      "Four services built around one single idea, and the five-step Par process: brief, three ideas, build, launch, wrap.",
    lang: "en",
  }),
  work: pageMeta({
    site: "Par Creative Agency",
    title: "Work",
    description:
      "The index of Par Creative Agency campaigns across food, fintech and culture; two campaigns have full case studies.",
    lang: "en",
  }),
  narenj: pageMeta({
    site: "Par Creative Agency",
    title: "The Narenj Campaign — “With the Pulp” for Narenj Beverage",
    description:
      "The full story of the two-week Narenj Campaign, “With the Pulp”: one honest sentence, 12 billboards and a temporary label on 80,000 bottles.",
    lang: "en",
    ogImage: "/img/par/cover-narenj.webp",
  }),
  ketab: pageMeta({
    site: "Par Creative Agency",
    title: "The Book Campaign — “To Be Continued” for Hasht Publishing",
    description:
      "The full story of the cultural Book Campaign, “To Be Continued”: posters that print only the first sentence of the novel.",
    lang: "en",
    ogImage: "/img/par/cover-ketab.webp",
  }),
  studio: pageMeta({
    site: "Par Creative Agency",
    title: "The Studio",
    description:
      "The nine-person team of Par Creative Agency off Karim Khan; the three house rules and the name and work of every member.",
    lang: "en",
  }),
  brief: pageMeta({
    site: "Par Creative Agency",
    title: "Brief form",
    description:
      "The one-page brief form of Par Creative Agency; seven fields, a plain answer within 48 working hours, and a tracking code for every brief.",
    lang: "en",
  }),
  contact: pageMeta({
    site: "Par Creative Agency",
    title: "Contact",
    description:
      "Address, phone and email for Par Creative Agency off Karim Khan in Tehran; office hours and a guide for printed parcels.",
    lang: "en",
  }),
} as const;
