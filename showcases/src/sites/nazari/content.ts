/* content.ts — all copy and data for Nazari (English, LTR).
 * Content lives here; JSX reads from this file. Fictional photographer; numbers are in-world. */

import { pageMeta } from "@/lib/seo";

export const brand = {
  name: "Nazari",
  fullName: "Sohrab Nazari",
  tagline: "Photographs of roads, water, and night crossings",
  city: "Rotterdam",
  since: "2015",
};

export const nav = [
  { href: "/nazari/series/", label: "Series" },
  { href: "/nazari/prints/", label: "Prints" },
  { href: "/nazari/about/", label: "About" },
  { href: "/nazari/contact/", label: "Contact" },
];

export const hero = {
  titleLead: "Photographs of roads, water, and",
  titleEm: "night crossings",
  lead: "Nazari is the studio of Sohrab Nazari, a photographer working in long exposure. Two series are shown in full on this site; three are archived.",
  meta: "Rotterdam — working alone since 2015",
  image: {
    src: "/img/nazari/hero-nazari.webp",
    alt: "Empty salt road crossing a dry lakebed at dawn, with hazy mountains at the horizon",
  },
  caption: "Salt flat road at dawn — east of Lake Urmia, 2021",
  cam: "f/11 · 25s · 24mm",
};

/* ---------------- series ---------------- */

export type SeriesItem = {
  slug: string;
  title: string;
  year: string;
  frames: string;
  note: string;
  href?: string;
  cover?: { src: string; alt: string };
};

export const series: SeriesItem[] = [
  {
    slug: "night-ferries",
    title: "Night Ferries",
    year: "2023",
    frames: "12 frames",
    note: "Long exposures from the decks of overnight ferries in the eastern Aegean. The sea reads as flat black; the lights stay sharp.",
    href: "/nazari/series/night-ferries/",
    cover: {
      src: "/img/nazari/series-night-1.webp",
      alt: "Ferry deck at night with soft cabin lights over dark water",
    },
  },
  {
    slug: "salt-roads",
    title: "Salt Roads",
    year: "2021",
    frames: "12 frames",
    note: "Made over three mornings on the dry lakebeds east of Lake Urmia. The roads exist only when the water is gone; trucks use them until the crust gives out.",
    href: "/nazari/series/salt-roads/",
    cover: {
      src: "/img/nazari/series-salt-1.webp",
      alt: "Salt road with faint tire lines crossing a dry lake in dawn mist",
    },
  },
  {
    slug: "paper-houses",
    title: "Paper Houses",
    year: "2019",
    frames: "12 frames",
    note: "Scale-model houses photographed until they stopped looking like models. Shot in one winter in a rented studio.",
  },
  {
    slug: "weather-stations",
    title: "Weather Stations",
    year: "2017",
    frames: "10 frames",
    note: "Automatic weather stations on mountain passes, photographed at the same hour on every visit. The instruments outlast the people who read them.",
  },
  {
    slug: "cut-flowers",
    title: "Cut Flowers",
    year: "2015",
    frames: "8 frames",
    note: "Florists' cold rooms before opening hours. One hour of light, one frame each. The first series.",
  },
];

/* ---------------- photos ---------------- */

export type PhotoData = {
  src: string;
  alt: string;
  title: string;
  cam: string;
};

export type MasonryPhoto = PhotoData & { shape: "t" | "p" | "s" | "w" };

export const saltRoadPhotos: PhotoData[] = [
  {
    src: "/img/nazari/series-salt-1.webp",
    alt: "Salt road with faint tire lines crossing a dry lake in dawn mist",
    title: "Salt road, first light",
    cam: "f/11 · 30s · 24mm",
  },
  {
    src: "/img/nazari/series-salt-2.webp",
    alt: "Cracked salt crust patterns lit by low raking dawn light",
    title: "Crust, low light",
    cam: "f/8 · 1/125s · 50mm",
  },
  {
    src: "/img/nazari/series-salt-3.webp",
    alt: "Abandoned wooden pier post standing in shallow salt water at dusk",
    title: "The old pier post",
    cam: "f/11 · 60s · 35mm",
  },
  {
    src: "/img/nazari/series-salt-4.webp",
    alt: "Distant truck on a straight desert road raising a dust trail",
    title: "Truck on the causeway",
    cam: "f/8 · 1/250s · 70mm",
  },
];

export const nightFerryPhotos: PhotoData[] = [
  {
    src: "/img/nazari/series-night-1.webp",
    alt: "Ferry deck at night with soft cabin lights over dark water",
    title: "Deck 6, cabin lights",
    cam: "f/4 · 8s · 28mm",
  },
  {
    src: "/img/nazari/series-night-2.webp",
    alt: "Harbour at night with moored boats and dock lights reflected in smooth water",
    title: "Harbour, moored boats",
    cam: "f/5.6 · 20s · 50mm",
  },
  {
    src: "/img/nazari/series-night-3.webp",
    alt: "Ship railing against a dark sea with faint lights at the horizon",
    title: "Railing, dark sea",
    cam: "f/4 · 15s · 35mm",
  },
];

/* frames shown on the home page masonry, mixed crops */
export const archivePhotos: MasonryPhoto[] = [
  {
    src: "/img/nazari/series-salt-2.webp",
    alt: "Cracked salt crust patterns lit by low raking dawn light",
    title: "Crust, low light",
    cam: "f/8 · 1/125s · 50mm",
    shape: "s",
  },
  {
    src: "/img/nazari/series-night-1.webp",
    alt: "Ferry deck at night with soft cabin lights over dark water",
    title: "Deck 6, cabin lights",
    cam: "f/4 · 8s · 28mm",
    shape: "t",
  },
  {
    src: "/img/nazari/series-salt-4.webp",
    alt: "Distant truck on a straight desert road raising a dust trail",
    title: "Truck on the causeway",
    cam: "f/8 · 1/250s · 70mm",
    shape: "w",
  },
  {
    src: "/img/nazari/series-night-3.webp",
    alt: "Ship railing against a dark sea with faint lights at the horizon",
    title: "Railing, dark sea",
    cam: "f/4 · 15s · 35mm",
    shape: "p",
  },
  {
    src: "/img/nazari/series-salt-3.webp",
    alt: "Abandoned wooden pier post standing in shallow salt water at dusk",
    title: "The old pier post",
    cam: "f/11 · 60s · 35mm",
    shape: "t",
  },
  {
    src: "/img/nazari/series-night-2.webp",
    alt: "Harbour at night with moored boats and dock lights reflected in smooth water",
    title: "Harbour, moored boats",
    cam: "f/5.6 · 20s · 50mm",
    shape: "s",
  },
];

/* ---------------- series detail pages ---------------- */

export type SeriesDetailData = {
  slug: string;
  title: string;
  year: string;
  lead: string;
  paragraphs: string[];
  specs: Array<[string, string]>;
  photos: PhotoData[];
};

export const seriesDetails: Record<"salt-roads" | "night-ferries", SeriesDetailData> = {
  "salt-roads": {
    slug: "salt-roads",
    title: "Salt Roads",
    year: "2021",
    lead: "Twelve frames made over three mornings on the dry lakebeds east of Lake Urmia.",
    paragraphs: [
      "The roads appear when the water is gone. Trucks use them until the salt crust gives out; then a new road is driven a few hundred metres to the side. What a map shows as open water is, in October 2021, a network of pale lines.",
      "Each frame was made between first light and an hour after sunrise, on a tripod, with long exposures of twenty to sixty seconds. The exposures erase the wind from the reeds and flatten the mist. What is left is the road and the light on it.",
      "The series has twelve frames. Four are shown here; the full set is in the book and in the studio's flat files.",
    ],
    specs: [
      ["Year", "2021"],
      ["Frames", "12; 4 shown here"],
      ["Camera", "35mm digital, tripod"],
      ["Printing", "Archival pigment on cotton rag, warm-gray tone"],
      ["Editions", "8 per frame; see prints"],
    ],
    photos: saltRoadPhotos,
  },
  "night-ferries": {
    slug: "night-ferries",
    title: "Night Ferries",
    year: "2023",
    lead: "Long exposures from the decks of overnight ferries in the eastern Aegean.",
    paragraphs: [
      "The camera sits braced on the deck rail; exposures run from eight to thirty seconds. The ferry holds still against its own motion. Passengers move through the frames and disappear.",
      "The sea reads as flat black. The ship's lights and the harbour lights stay sharp. Between the two there is nothing to see, which is the subject of the series.",
      "Twelve frames, made over four crossings in the summer of 2023. Three are shown here.",
    ],
    specs: [
      ["Year", "2023"],
      ["Frames", "12; 3 shown here"],
      ["Camera", "35mm digital, braced on the rail"],
      ["Printing", "Archival pigment on cotton rag, warm-gray tone"],
      ["Editions", "8 per frame; see prints"],
    ],
    photos: nightFerryPhotos,
  },
};

/* ---------------- exhibitions ---------------- */

export type Exhibition = {
  year: string;
  title: string;
  venue: string;
  city: string;
  kind: string;
};

export const exhibitions: Exhibition[] = [
  { year: "2024", title: "Night Ferries", venue: "Dockwater Project Room", city: "Rotterdam", kind: "Solo" },
  { year: "2023", title: "Slow Light", venue: "Nine Dials Gallery", city: "London", kind: "Group" },
  { year: "2022", title: "Salt Roads", venue: "Grid Photo Fair", city: "Copenhagen", kind: "Book table" },
  { year: "2021", title: "Salt Roads", venue: "The Long Room", city: "Antwerp", kind: "Solo" },
  { year: "2019", title: "Paper Houses", venue: "Old Port Studio, with Mira Havel", city: "Ghent", kind: "Two-person" },
];

export const exhibitionsNote =
  "Weather Stations and Cut Flowers were not exhibited. All venues above are private or independent spaces.";

export const book = {
  title: "Night Ferries",
  format: "24 pages, 18 × 24 cm, self-published, 2023",
  status: "Out of print.",
};

/* ---------------- prints ---------------- */

export type PrintItem = {
  title: string;
  size: string;
  edition: string;
  price: string;
};

export const prints: PrintItem[] = [
  { title: "Salt road, first light", size: "40 × 50 cm", edition: "edition of 8", price: "€650" },
  { title: "Crust, low light", size: "30 × 40 cm", edition: "edition of 8", price: "€480" },
  { title: "The old pier post", size: "40 × 50 cm", edition: "edition of 8", price: "€650" },
  { title: "Deck 6, cabin lights", size: "50 × 65 cm", edition: "edition of 8", price: "€720" },
  { title: "Harbour, moored boats", size: "30 × 40 cm", edition: "edition of 8", price: "€480" },
  { title: "Railing, dark sea", size: "50 × 65 cm", edition: "edition of 8", price: "€720" },
];

export const printSizes = ["30 × 40 cm", "40 × 50 cm", "50 × 65 cm"];

export const printsCopy = {
  lead: "Editions of eight, printed in the studio on cotton rag and toned to a warm gray. Each print is signed and numbered on the verso.",
  notes: [
    "Framing is not offered. Prints ship rolled in a tube, insured, within two weeks of an inquiry being settled.",
    "Frames from the archived series are printed on request; write directly about those.",
  ],
};

/* ---------------- about ---------------- */

export const about = {
  lead: "Sohrab Nazari photographs roads, ferries, and lakebeds — the places where built things stop.",
  paragraphs: [
    "He was born in 1988, moved to Rotterdam in 2012, and has worked alone since the first series. One series at a time; each is finished before the next begins.",
    "The work is made at dawn or after dark, in long exposure, on a tripod. Wind, water, and cloud are erased by the exposure; what is left is structure and light.",
    "Prints are made in the studio on cotton paper, in editions of eight, toned to a warm gray. Nothing is staged. Nothing is retouched beyond exposure and tone.",
    "If a frame needs an explanation, it is not printed.",
  ],
  portrait: {
    src: "/img/nazari/portrait-desk.webp",
    alt: "Darkroom desk with prints drying on a line under warm safelight, a loupe and contact sheets beside them",
    caption: "The studio desk, prints drying",
    cam: "Rotterdam, 2024",
  },
};

/* ---------------- contact ---------------- */

export const contactInfo = {
  email: "studio@nazari.photos",
  city: "Merwehaven, Rotterdam",
  hours: "No fixed hours. Written contact only.",
  representation: "Not currently represented. Direct contact only.",
  printsNote: "For print inquiries, use the form on the prints page.",
  newsletterLead:
    "An email when a new series is published or a new edition opens. Four or five a year; nothing else.",
};

/* ---------------- per-page metadata ---------------- */

export const pageMetaMap = {
  home: pageMeta({
    site: "Nazari",
    title: "Photographs of roads, water, and night crossings",
    description:
      "Nazari is the studio of Sohrab Nazari, a photographer working in long exposure in Rotterdam. Series, exhibitions, and print editions.",
    lang: "en",
    ogImage: "/img/nazari/hero-nazari.webp",
  }),
  series: pageMeta({
    site: "Nazari",
    title: "Series",
    description: "Five photographic series made since 2015. Two are shown in full; three are archived.",
    lang: "en",
  }),
  saltRoads: pageMeta({
    site: "Nazari",
    title: "Salt Roads (2021)",
    description:
      "Twelve long-exposure frames of the roads that appear on the dry lakebeds east of Lake Urmia when the water is gone.",
    lang: "en",
    ogImage: "/img/nazari/series-salt-1.webp",
  }),
  nightFerries: pageMeta({
    site: "Nazari",
    title: "Night Ferries (2023)",
    description:
      "Long exposures from the decks of overnight ferries in the eastern Aegean; the sea reads as flat black, the lights stay sharp.",
    lang: "en",
    ogImage: "/img/nazari/series-night-1.webp",
  }),
  about: pageMeta({
    site: "Nazari",
    title: "About the photographer",
    description: "Sohrab Nazari, photographer. Rotterdam. Long exposure at dawn and after dark; editions of eight.",
    lang: "en",
    ogImage: "/img/nazari/portrait-desk.webp",
  }),
  prints: pageMeta({
    site: "Nazari",
    title: "Prints, editions of eight",
    description: "Available editions from the Salt Roads and Night Ferries series, printed and toned in the studio.",
    lang: "en",
  }),
  contact: pageMeta({
    site: "Nazari",
    title: "Contact",
    description: "Write to the studio directly, or sign up for occasional notes on new series and editions.",
    lang: "en",
  }),
};
