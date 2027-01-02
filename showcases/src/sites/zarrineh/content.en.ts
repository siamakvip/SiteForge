/* content.en.ts — English tree of the Zarrineh jewelry workshop (translated mirror of content.ts).
 * All user-visible copy lives here; the EN JSX reads from this file.
 * Numbers and prices are identical to the Persian tree, in Latin digits and Gregorian dates.
 * Server-safe (no client dependency, same as content.ts). */

/* Latin-digit Toman formatter for the English tree (same numeric values as the Persian tree). */
export const tomanEn = (n: number) => n.toLocaleString("en-US") + " Toman";

export const brand = {
  name: "Zarrineh Jewelry",
  short: "Zarrineh",
  tagline:
    "A three-generation jewelry workshop in Tehran's gold bazaar; hand work joined with CAD, and a certified dossier for every piece.",
  since: "1969",
};

export const nav = [
  { href: "/en/zarrineh/", label: "Home" },
  { href: "/en/zarrineh/collections/", label: "Collections" },
  { href: "/en/zarrineh/atelier/", label: "Atelier" },
  { href: "/en/zarrineh/services/", label: "Services" },
];

export const hero = {
  kicker: "Jewelry & watches — a family workshop, since 1969",
  title: "A three-generation jewelry workshop in Tehran's gold bazaar",
  lead:
    "Hand work joined with CAD modeling; every piece carries its serial number and certified dossier. Our specialty is the bespoke ring made to your own drawing.",
  meta: ["At the bench since 1969", "More than 6,200 pieces delivered", "A certified dossier for every piece"],
  image: { src: "/img/zarrineh/hero-macro.webp", alt: "Macro view of the final polish on a gold and gemstone piece on the Zarrineh workshop bench" },
  caption: "Final polish under the loupe — the Zarrineh workbench",
};

/* ---------- Products ---------- */

export type Cat = "Rings" | "Pendants" | "Watches" | "Bridal Sets" | "Bracelets";

export type Product = {
  slug: string;
  name: string;
  cat: Cat;
  price: number; // Toman
  weight: string;
  karat: string;
  stone: string;
  serial: string;
  line?: "Marvasi 1404";
  image: string;
  alt: string;
  blurb: string;
  href?: string;
};

export const products: Product[] = [
  {
    slug: "ring-ava",
    name: "Ava Ring",
    cat: "Rings",
    price: 152000000,
    weight: "4.85 g",
    karat: "18K",
    stone: "Brilliant-cut diamond, 0.21 ct, color G, VS1 clarity",
    serial: "ZR-1404-0217",
    line: "Marvasi 1404",
    image: "/img/zarrineh/ring-ava.webp",
    alt: "The Ava gold ring with its brilliant-cut diamond on a dark ground",
    blurb: "A square-section shank with the stone set by hand; open at the back so the size can be adjusted.",
    href: "/en/zarrineh/shop/products/ring-ava/",
  },
  {
    slug: "eng-homa",
    name: "Homa Ring",
    cat: "Rings",
    price: 118000000,
    weight: "4.10 g",
    karat: "18K",
    stone: "Blue sapphire, 1.2 ct",
    serial: "ZR-1404-0142",
    image: "/img/zarrineh/hero-macro.webp",
    alt: "Macro of the Homa Ring with its blue sapphire and champagne-gold mount",
    blurb: "A sapphire held in four protective claws; light enough for everyday wear.",
  },
  {
    slug: "eng-azin",
    name: "Azin Ring",
    cat: "Rings",
    price: 49500000,
    weight: "3.60 g",
    karat: "18K",
    stone: "No center stone; customer-supplied stones set free of charge",
    serial: "ZR-1404-0165",
    image: "/img/zarrineh/ring-ava.webp",
    alt: "The plain Azin gold band seen from the front",
    blurb: "A clean band with a mirror finish; made to carry a family stone.",
  },
  {
    slug: "gholabai-shab",
    name: "Gholabai-e Shab — Night Sweet Pendant",
    cat: "Pendants",
    price: 98500000,
    weight: "7.20 g",
    karat: "18K",
    stone: "Nishapur turquoise, 0.9 ct",
    serial: "ZR-1404-0224",
    line: "Marvasi 1404",
    image: "/img/zarrineh/gholabai.webp",
    alt: "The Gholabai-e Shab pendant with its fine gold weave and turquoise drop",
    blurb: "A hand-woven gholabai chain with a turquoise drop; handmade spring-ring clasp.",
    href: "/en/zarrineh/shop/products/gholabai-shab/",
  },
  {
    slug: "ghav-zarre",
    name: "Zarre Pendant",
    cat: "Pendants",
    price: 36500000,
    weight: "2.90 g",
    karat: "18K",
    stone: "No stones",
    serial: "ZR-1404-0171",
    image: "/img/zarrineh/gholabai.webp",
    alt: "The delicate Zarre Pendant on a slender gold chain",
    blurb: "Minimal weight, made for every day; a soft, light rolo chain.",
  },
  {
    slug: "ghav-toranj",
    name: "Toranj Pendant",
    cat: "Pendants",
    price: 68500000,
    weight: "5.40 g",
    karat: "18K",
    stone: "7 mm cultured pearl",
    serial: "ZR-1404-0183",
    image: "/img/zarrineh/hero-macro.webp",
    alt: "Detail of the Toranj drop with its pearl, in the workshop macro",
    blurb: "A toranj-medallion drop with a pearl; of the same family as the Homa Ring.",
  },
  {
    slug: "saat-sarv",
    name: "Sarv Watch",
    cat: "Watches",
    price: 187500000,
    weight: "6.5 g (gold-plated)",
    karat: "18K gold over a steel case",
    stone: "Natural mother-of-pearl dial",
    serial: "ZR-1404-0188",
    image: "/img/zarrineh/collection.webp",
    alt: "The Sarv gold watch with a champagne case on a dark ground",
    blurb: "A Japanese Miyota movement; 36 mm across, water-resistant to 5 ATM.",
  },
  {
    slug: "saat-shabane",
    name: "Shabaneh Watch",
    cat: "Watches",
    price: 214000000,
    weight: "7.1 g (gold-plated)",
    karat: "18K gold over a steel case",
    stone: "Black dial with champagne markers",
    serial: "ZR-1404-0229",
    line: "Marvasi 1404",
    image: "/img/zarrineh/collection.webp",
    alt: "The Shabaneh watch with a black dial and golden mesh bracelet",
    blurb: "A black dial with champagne hands; mesh bracelet with a folding clasp.",
  },
  {
    slug: "aroos-mitra",
    name: "Mitra Bridal Set",
    cat: "Bridal Sets",
    price: 586000000,
    weight: "24.60 g (total)",
    karat: "18K",
    stone: "Brilliant-cut diamonds, 0.48 ct in total",
    serial: "ZR-1404-0210",
    line: "Marvasi 1404",
    image: "/img/zarrineh/collection.webp",
    alt: "The Mitra bridal set: pendant, earrings and bracelet in the showcase",
    blurb: "Pendant, earrings and bracelet; a three-piece set drawn as one family.",
  },
  {
    slug: "aroos-shabnam",
    name: "Shabnam Bridal Set",
    cat: "Bridal Sets",
    price: 268000000,
    weight: "19.40 g (total)",
    karat: "18K",
    stone: "No stones; hand-woven gholabai chain",
    serial: "ZR-1404-0195",
    image: "/img/zarrineh/hero-macro.webp",
    alt: "Macro of the gold gholabai weave of the Shabnam bridal set",
    blurb: "Woven entirely by hand; light enough to sit well on a bridal neckline.",
  },
];

export const chipCats: Array<"All" | Cat> = ["All", "Rings", "Pendants", "Watches", "Bridal Sets", "Bracelets"];

export const rowOrder: Cat[] = ["Rings", "Pendants", "Watches", "Bridal Sets"];

/** Price with thousands separators — for server pages (same numeric values as the Persian tree). */
export function priceEn(n: number): string {
  return tomanEn(n);
}

/** Safe fetch of a piece by slug; throws when missing (for product pages). */
export function productBySlug(slug: string): Product {
  const found = products.find((x) => x.slug === slug);
  if (!found) throw new Error(`product ${slug} missing`);
  return found;
}

/* ---------- The Marvasi 1404 collection ---------- */

export const marvasi = {
  name: "Marvasi 1404",
  crumb: "Collection",
  intro: [
    "Marvasi 1404 is our limited line for 2025–26: twelve pieces whose patterns are redrawn from the girih lattice that crowns the Sara-ye Malek gateway of the bazaar — the interlaced knotwork the collection is named after. Each piece carries a serial number from the “ZR-1404” series, and its certified dossier is delivered with a printed copy.",
    "The first four pieces are in the showcase now; the rest are made in serial order. To see a piece that has not reached the showcase yet, book a visit through the atelier page. For wedding dates, place your bespoke-ring order more than three weeks ahead.",
  ],
  pieceHeading: "Pieces in the collection",
  extraPieces: [
    { name: "Marvasi Bracelet", serial: "ZR-1404-0231", note: "In the making — January 2026" },
    { name: "Marvasi Earrings", serial: "ZR-1404-0239", note: "In the making — February 2026" },
  ],
};

/* ---------- Atelier ---------- */

export const atelierSteps = [
  {
    num: "01",
    title: "Conversation & sketch",
    text: "The drawing takes shape on paper while you describe it; a few lines get crossed out until what is on the page sits close to what is in your mind. Bring a photo, a swatch of fabric or an old family piece and it joins the design too.",
  },
  {
    num: "02",
    title: "CAD modeling",
    text: "The sketch becomes a three-dimensional model; the exact weight and price are read off this model before anything is made. We go through the model with you, angle by angle, before it is approved.",
  },
  {
    num: "03",
    title: "Wax & casting",
    text: "The model is printed in wax and cast in the workshop furnace. The mould belongs to your order alone and is never reused for another client.",
  },
  {
    num: "04",
    title: "Polish & serial number",
    text: "Hand polishing, stone setting, and at the end the engraved serial number and karat mark. The certified dossier — weight, karat, stone and serial number — is packed alongside the piece.",
  },
];

export const designForm = {
  budgets: ["Under 100 million Toman", "100–300 million Toman", "300–600 million Toman", "Above 600 million Toman"],
  dues: ["Three to four weeks", "One to two months", "Flexible"],
  note: "A design commission starts with a deposit; the final weight and price are locked once you approve the CAD model, and they do not change afterwards.",
};

export const atelierImages = {
  cad: { src: "/img/zarrineh/cad-sketch.webp", alt: "CAD modeling screen of a bespoke ring on the workshop monitor" },
  workshop: { src: "/img/zarrineh/workshop.webp", alt: "The Zarrineh workbench with jewelry tools and a piece in progress" },
};

/* ---------- Services ---------- */

export const servicesIntro = {
  title: "Repairs & Appraisals",
  lead: "Our bench is open to pieces made outside Zarrineh as well. The prices below are base rates; the final quote is given after we see the piece, and we confirm it with you before any work begins.",
};

export const servicePrices: Array<{ name: string; note: string; price: string }> = [
  { name: "Ultrasonic cleaning", note: "For set pieces and chains", price: "450,000 Toman" },
  { name: "Surface polish & refinishing", note: "Removes light surface scratches", price: "From 2,800,000 Toman" },
  { name: "Ring resizing", note: "Up or down, by up to two sizes", price: "From 5,500,000 Toman" },
  { name: "Stone replacement & setting", note: "Your own stone or one from our stock", price: "From 3,500,000 Toman" },
  { name: "Clasp & chain repair", note: "Spring-ring, folding and hook clasps", price: "From 4,200,000 Toman" },
  { name: "Appraisal & certified dossier", note: "Precision weighing and a karat report", price: "9,500,000 Toman" },
];

export const careFaq = [
  {
    id: "pearl",
    title: "How often should pearl pieces be inspected?",
    body: "Bring knotted pearl pieces in once a year; the thread and its connecting knots wear with use. Inspection is free for pieces made at Zarrineh.",
  },
  {
    id: "clean",
    title: "How do I clean gold at home?",
    body: "Warm water and a mild soap are enough; a soft brush for the backs of the stones. Skip baking soda and toothpaste — they scratch the surface.",
  },
  {
    id: "old",
    title: "Do you appraise old family pieces too?",
    body: "Yes; the appraisal is done with precision weighing and a karat test, and we issue a certified dossier. The piece stays in our custody, insured, for the duration of the work.",
  },
];

/* ---------- Contact ---------- */

export const contact = {
  address: "Tehran Grand Bazaar, goldsmiths' row, Sara-ye Malek, No. 31, second floor",
  phone: "021-33902471",
  email: "info@zarineh.ir",
  hours: "Saturday to Thursday, 10:00–19:00",
  note: "The day's gold rate is posted in the showcase every morning. For a quote by phone, the estimate is sharper if you know the weight and karat of the piece.",
  inquiryCats: ["Rings", "Pendants", "Watches", "Bridal Sets", "Bespoke design", "Heirloom appraisal"],
};

/* ---------- Home page ---------- */

export const passportSection = {
  title: "The Certified Dossier",
  text: [
    "Every piece that leaves the workshop carries its dossier: the exact weight, the karat, the type and specification of the stones, and the serial number engraved on the piece itself. For insurance, for an appraisal years from now, or for the day you want the piece reworked, everything is on paper.",
    "Grandfather made this dossier mandatory back in 1983; it looked like an eccentricity then, and today it is the measure of our work.",
  ],
  link: { href: "/en/zarrineh/shop/products/ring-ava/", label: "A sample dossier — the Ava Ring" },
};

export const facts = [
  { num: "1969", label: "The year the workshop opened" },
  { num: "3", label: "Generations at one bench" },
  { num: "21 days", label: "Average lead time for a bespoke commission" },
];

export const quote = {
  text: "My father started the serial numbers; he used to say the gold belongs to the client, but the reputation belongs to the workshop.",
  cite: "Kazem Zarrinpour, second generation of the workshop",
};

/* ---------- Metadata ---------- */

export const pageMetaMap = {
  home: {
    title: "Zarrineh | A three-generation jewelry workshop in Tehran's gold bazaar",
    description:
      "Jewelry made where hand work meets CAD; every piece carries a serial number and a certified dossier. Our specialty is the bespoke ring built from your sketch.",
  },
  collections: {
    title: "Zarrineh | Collections & the shop",
    description: "Rings, pendants, watches and bridal sets; every piece with its serial number and certified dossier.",
  },
  marvasi: {
    title: "Zarrineh | The Marvasi 1404 collection",
    description:
      "The limited pieces of the Marvasi 1404 line for 2025–26, named for the girih lattice of the Sara-ye Malek gateway; serial numbers from the ZR-1404 series, each with a certified dossier.",
  },
  ringAva: {
    title: "Zarrineh | Ava Ring",
    description:
      "An 18K gold ring with a 0.21 ct brilliant-cut diamond; serial ZR-1404-0217, delivered with its certified dossier.",
  },
  gholabaiShab: {
    title: "Zarrineh | Gholabai-e Shab — Night Sweet Pendant",
    description:
      "An 18K gold hand-woven gholabai chain with Nishapur turquoise; serial ZR-1404-0224, delivered with its certified dossier.",
  },
  atelier: {
    title: "Zarrineh | The atelier & bespoke design",
    description: "How a bespoke commission is made at Zarrineh: sketch, CAD, wax, casting and the engraved serial number.",
  },
  services: {
    title: "Zarrineh | Repair & appraisal services",
    description: "Base-rate price table for repairs, polishing and appraisals at the Zarrineh workshop, Tehran gold bazaar.",
  },
  contact: {
    title: "Zarrineh | Contact & today's gold quote",
    description: "Address, telephone and the daily quote inquiry form for the Zarrineh jewelry workshop in Tehran's gold bazaar.",
  },
} as const;
