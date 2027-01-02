/* content.en.ts — every user-visible string and datum for the English (LTR)
 * edition of the Avijeh clothing atelier site.
 * All content lives here; JSX reads its copy from this file.
 * Imported by both server and client code, so it stays pure data + pure functions.
 *
 * Structural parity with content.ts: same export names and shapes, translated
 * copy. Slugs, route segments (/en/avijeh/...), image paths, numeric prices
 * and the AVIJEH10 code are unchanged; only display text is translated. */

export const brand = {
  name: "Avijeh",
  full: "Avijeh Clothing Atelier",
  tagline:
    "Twelve designs per season; fabric from the weaving workshops of Kashan, sewn in Tehran.",
  season: "Autumn 2025",
  address: "Tehran, Fereshteh St., Asad Alley, No. 14, Second Floor",
  phone: "021-22398450",
  email: "atelier@avijeh.ir",
  hours: "Saturday to Thursday, 10:00–19:00",
  visitNote:
    "For fittings or size advice just walk in; if you want to try several pieces side by side, call ahead and we will set aside the time.",
};

export const nav = [
  { href: "/en/avijeh/", label: "Home" },
  { href: "/en/avijeh/shop/", label: "Shop" },
  { href: "/en/avijeh/brand/", label: "Brand" },
  { href: "/en/avijeh/contact/", label: "Contact" },
];

/* ---------- price formatting (safe on server and client) ---------- */

/* Latin money format: "2,480,000 Toman". */
export const tomanEn = (n: number) => n.toLocaleString("en-US") + " Toman";

/* Legacy helper names kept for structural parity with content.ts. */
export function priceFa(n: number): string {
  return tomanEn(n);
}

export function faPrice(n: number): string {
  return n.toLocaleString("en-US");
}

/* ---------- named colors ---------- */

export type NamedColor = { name: string; hex: string };

export const colorCatalog: NamedColor[] = [
  { name: "Pomegranate", hex: "#6E1E2A" },
  { name: "Bone", hex: "#E9E2D4" },
  { name: "Charcoal", hex: "#3B3B39" },
  { name: "Camel", hex: "#A8896A" },
  { name: "Indigo", hex: "#2E3542" },
  { name: "Olive Green", hex: "#55573B" },
  { name: "Dove Grey", hex: "#6E6C68" },
];

/* ---------- product catalog ---------- */

export type SizeSystem = "letter" | "number" | "one";

export type Product = {
  slug: string;
  num: string;
  name: string;
  cat: "Coat" | "Shirt" | "Trousers" | "Knitwear" | "Accessories";
  price: number;
  fabric: number;
  sew: number;
  colors: NamedColor[];
  sizes: string[];
  sizeSystem: SizeSystem;
  image: string;
  alt: string;
  desc: string;
  composition: Array<[string, string]>;
  remaining: number;
  release: number;
  href?: string;
};

const C = {
  anari: { name: "Pomegranate", hex: "#6E1E2A" },
  estekhani: { name: "Bone", hex: "#E9E2D4" },
  zoghali: { name: "Charcoal", hex: "#3B3B39" },
  shatri: { name: "Camel", hex: "#A8896A" },
  nili: { name: "Indigo", hex: "#2E3542" },
  zeytuni: { name: "Olive Green", hex: "#55573B" },
  dudi: { name: "Dove Grey", hex: "#6E6C68" },
} as const;

const LETTER_SIZES = ["S", "M", "L", "XL"];
const NUMBER_SIZES = ["34", "36", "38", "40", "42", "44"];

export const products: Product[] = [
  {
    slug: "palta-pashmi",
    num: "01",
    name: "Two-Pocket Wool Coat",
    cat: "Coat",
    price: 2480000,
    fabric: 1290000,
    sew: 1190000,
    colors: [C.anari, C.shatri, C.zoghali],
    sizes: LETTER_SIZES,
    sizeSystem: "letter",
    image: "/img/avijeh/look-palta.webp",
    alt: "Pomegranate wool coat on a model, seen from behind in natural light",
    desc: "A coat with a plain collar and two hidden pockets; dense Kashan merino wool for the days when the air turns cold and looking composed still matters. Cotton lining, horn buttons.",
    composition: [
      ["Composition", "70% Kashan merino wool, 30% polyester"],
      ["Fabric weight", "480 g/m"],
      ["Lining", "Cotton, colorfast"],
      ["Care", "Dry clean; iron below 150°C"],
    ],
    remaining: 23,
    release: 8,
    href: "/en/avijeh/shop/palta-pashmi/",
  },
  {
    slug: "pirahan-katan",
    num: "02",
    name: "Open-Collar Linen Shirt",
    cat: "Shirt",
    price: 890000,
    fabric: 410000,
    sew: 480000,
    colors: [C.estekhani, C.nili, C.zeytuni],
    sizes: LETTER_SIZES,
    sizeSystem: "letter",
    image: "/img/avijeh/look-pirahan.webp",
    alt: "Bone linen shirt with an open collar, worn with wide pleated trousers",
    desc: "A light linen shirt with an open collar and mother-of-pearl buttons; the everyday layer for cool autumn days. Kashan linen, plant-dyed, with a collar that keeps its shape through ten washes.",
    composition: [
      ["Composition", "100% Kashan linen, plant-dyed"],
      ["Fabric weight", "220 g/m"],
      ["Buttons", "Natural mother-of-pearl"],
      ["Care", "Cold wash, dry in the shade"],
    ],
    remaining: 41,
    release: 7,
    href: "/en/avijeh/shop/pirahan-katan/",
  },
  {
    slug: "shalvar-abri",
    num: "03",
    name: "Pleated Cloud-Weave Trousers",
    cat: "Trousers",
    price: 1150000,
    fabric: 520000,
    sew: 630000,
    colors: [C.zoghali, C.shatri, C.anari],
    sizes: NUMBER_SIZES,
    sizeSystem: "number",
    image: "/img/avijeh/look-shalvar.webp",
    alt: "Wide cloud-weave trousers with front pleats on a model",
    desc: "Wide trousers with front pleats and a covered elastic back waist; easy to sit in all day, tidy enough for an afternoon meeting. Hems are finished to the length you prefer.",
    composition: [
      ["Composition", "95% power-loomed cotton, 5% elastane"],
      ["Fabric weight", "310 g/m"],
      ["Waistband", "Covered elastic with a fabric belt"],
      ["Care", "Cold wash; no bleach"],
    ],
    remaining: 12,
    release: 6,
  },
  {
    slug: "baft-merino",
    num: "04",
    name: "Merino Crew-Neck Knit",
    cat: "Knitwear",
    price: 1320000,
    fabric: 640000,
    sew: 680000,
    colors: [C.estekhani, C.dudi, C.anari],
    sizes: LETTER_SIZES,
    sizeSystem: "letter",
    image: "/img/avijeh/look-palta.webp",
    alt: "Bone crew-neck knit on an atelier mannequin",
    desc: "A crew-neck knit in soft merino wool; warmth without the itch. The edges are hand-linked and the neckline keeps its shape well past the season.",
    composition: [
      ["Composition", "100% merino wool, spun in Kashan"],
      ["Knit", "12-gauge; hand-linked edges"],
      ["Care", "Hand wash with wool shampoo"],
    ],
    remaining: 8,
    release: 5,
  },
  {
    slug: "pirahan-foter",
    num: "05",
    name: "Striped French-Terry Shirt",
    cat: "Shirt",
    price: 980000,
    fabric: 460000,
    sew: 520000,
    colors: [C.shatri, C.anari],
    sizes: LETTER_SIZES,
    sizeSystem: "letter",
    image: "/img/avijeh/look-pirahan.webp",
    alt: "Camel striped French-terry shirt with a chest pocket",
    desc: "A striped French-terry shirt with a chest pocket; it stands on its own and sits quietly under a coat. The stripes are woven into the cloth, not printed over it.",
    composition: [
      ["Composition", "100% striped cotton French terry"],
      ["Fabric weight", "290 g/m"],
      ["Pocket", "Chest pocket with a fabric binding"],
      ["Care", "Cold wash, inside out"],
    ],
    remaining: 27,
    release: 4,
  },
  {
    slug: "shalvar-jigar",
    num: "06",
    name: "Slim Wool Trousers",
    cat: "Trousers",
    price: 1290000,
    fabric: 610000,
    sew: 680000,
    colors: [C.zoghali, C.nili],
    sizes: NUMBER_SIZES,
    sizeSystem: "number",
    image: "/img/avijeh/look-shalvar.webp",
    alt: "Charcoal slim trousers with a pressed front crease",
    desc: "Slim trousers in a wintry wool cloth; a pressed front crease, deep pockets and a separate fabric belt. Cut for Tehran’s dry winters.",
    composition: [
      ["Composition", "65% wool, 35% polyester"],
      ["Fabric weight", "440 g/m"],
      ["Details", "Permanent crease, detachable belt"],
      ["Care", "Dry clean"],
    ],
    remaining: 15,
    release: 3,
  },
  {
    slug: "shal-pashmi",
    num: "07",
    name: "Woven Wool Scarf",
    cat: "Accessories",
    price: 540000,
    fabric: 260000,
    sew: 280000,
    colors: [C.anari, C.estekhani, C.zoghali],
    sizes: ["One size"],
    sizeSystem: "one",
    image: "/img/avijeh/fabric-detail.webp",
    alt: "Close-up of a woven wool scarf with a hand-stitched fringe",
    desc: "A woven scarf with a hand-knotted fringe; 190 by 65 centimetres, light but warm. Dyed in the same baths as the coats, so the two read as one when worn together.",
    composition: [
      ["Composition", "100% Kashan wool"],
      ["Dimensions", "190 × 65 cm"],
      ["Fringe", "Hand-knotted"],
      ["Care", "Dry clean"],
    ],
    remaining: 60,
    release: 2,
  },
  {
    slug: "pirahan-katan-kootah",
    num: "08",
    name: "Short-Sleeve Linen Shirt",
    cat: "Shirt",
    price: 760000,
    fabric: 350000,
    sew: 410000,
    colors: [C.estekhani, C.zeytuni],
    sizes: LETTER_SIZES,
    sizeSystem: "letter",
    image: "/img/avijeh/look-pirahan.webp",
    alt: "Bone short-sleeve linen shirt on a mannequin",
    desc: "A short-sleeve linen shirt with a closed collar; the simplest piece in the wardrobe and the most demanding to sew — every seam is folded twice and stitched twice.",
    composition: [
      ["Composition", "100% linen"],
      ["Fabric weight", "190 g/m"],
      ["Seams", "Double-folded, twin-stitched"],
      ["Care", "Cold wash; hot iron"],
    ],
    remaining: 35,
    release: 1,
  },
];

export const categories = ["All", "Coat", "Shirt", "Trousers", "Knitwear", "Accessories"] as const;

export function productBySlug(slug: string): Product | undefined {
  return products.find((p) => p.slug === slug);
}

/* ---------- size charts ---------- */

export type SizeChart = { cols: string[]; rows: string[][]; note: string };

export const sizeCharts: Record<"letter" | "number", SizeChart> = {
  letter: {
    cols: ["Size", "Chest", "Waist", "Hips", "Sleeve length"],
    rows: [
      ["S", "88", "70", "94", "59"],
      ["M", "94", "76", "100", "60"],
      ["L", "100", "82", "106", "61"],
      ["XL", "106", "88", "112", "62"],
    ],
    note: "All measurements are in centimetres with a ±2 cm tolerance; measure over the body without thick underlayers.",
  },
  number: {
    cols: ["Size", "Waist", "Hips", "Inseam"],
    rows: [
      ["34", "76", "98", "72"],
      ["36", "80", "102", "72"],
      ["38", "84", "106", "74"],
      ["40", "88", "110", "74"],
      ["42", "92", "114", "76"],
      ["44", "96", "118", "76"],
    ],
    note: "Trouser sizes follow the waist; if you are between two sizes, take the larger one — hemming is free at the atelier.",
  },
};

/* ---------- cart, discount and shipping ---------- */

export const promoCode = { code: "AVIJEH10", percent: 10 } as const;

export const cities = ["Tehran", "Karaj", "Other cities"] as const;

export type ShippingOption = { id: string; label: string; cost: number; local: boolean };

export const shippingOptions: ShippingOption[] = [
  { id: "post", label: "Express post — 3 to 5 business days", cost: 48000, local: false },
  { id: "peyk", label: "Bike courier — same day", cost: 35000, local: true },
  { id: "atelier", label: "Atelier pickup — free", cost: 0, local: true },
];

/* ---------- home page copy ---------- */

export const hero = {
  kicker: "The Autumn 2025 Collection — Limited Run",
  mega1: "Twelve designs,",
  mega2: "120 of each.",
  lead: "Avijeh is a small clothing atelier in Tehran. The fabric comes from the workshops of Kashan, is sewn in the same atelier, and the price — fabric and stitching, both — is written on the same page.",
  image: {
    src: "/img/avijeh/campaign-hero.webp",
    alt: "Avijeh autumn campaign frame; two figures in a wool coat and a linen shirt, seen from behind",
    width: 1344,
    height: 768,
  },
  meta: ["Fabric: Kashan workshops", "Sewing: the Tehran atelier", "Returns: 7 days", "Price: itemized"],
};

export const stats = [
  { num: "12", label: "Designs each season" },
  { num: "120", label: "Pieces of each design, never more" },
  { num: "7", label: "Days in the return window" },
  { num: "2", label: "Parts to every price: fabric and stitching" },
];

export const intro = {
  title: "For those who buy less, and better.",
  text: "Each season we sew twelve designs and only 120 pieces of each. When a design sells out it is not sewn again until the following season — the bolt of cloth it came from no longer exists, and repeating a stitch serves neither side. What you buy should be worn for years, not for one season.",
};

export const lookbook = {
  head: "Three looks from Autumn 2025",
  asideTitle: "The Season Lookbook",
  asideText:
    "Every season, before release, we photograph the collection in the very garments we sell — not in made-for-show samples. What you see in the pictures is what arrives in the parcel.",
};

export const transparency = {
  head: "Every price has two parts",
  text: "We do not set the fabric share; the Kashan workshop quotes it and we print it as given. The stitching share is the atelier tailor’s hours. There is no hidden share — brand, middleman, imaginary discount — anywhere in the price.",
  exampleSlug: "palta-pashmi",
  link: "Our full pricing approach",
};

export const atelierBlock = {
  head: "The atelier, and how to find it",
  text: "The Avijeh atelier sits on Fereshteh Street: two cutting tables, two industrial machines, and a fabric room that smells of Kashan dye paste. You can try a garment on before buying, look at the seams up close, and ask which workshop the cloth came from. Online orders pass across these same tables.",
  fabricNote:
    "Fabrics arrive from Kashan every summer; after dyeing they are stored on numbered bolts, so a design’s number stays tied to the bolt it was cut from.",
};

export const newsletter = {
  head: "The Seasonal Newsletter",
  text: "One email each season: the release date of the new collection and that season’s size chart. Nothing more, and no advertising.",
  okNote: "Your address is on the autumn newsletter list.",
  demoNote: "This form is for display; no email is sent.",
};

/* ---------- brand page ---------- */

export const brandPage = {
  head: "How we work",
  lead: "Avijeh has no grand philosophy — a few small decisions, repeated every season and written down here without varnish.",
  paragraphs: [
    "A small atelier with limited production: 12 designs each season, 120 pieces of each. The cap is one we set for ourselves, not to starve the market. At this scale every garment passes through three pairs of hands in the same room, from the first cut to the last button, and quality stays inspectable.",
    "Fabric comes from the weaving workshops of Kashan. Every summer we travel there, look at the bolts up close and buy for the whole season ahead. Which means the colors are finite: when the pomegranate cloth runs out, there is no pomegranate coat until the following summer.",
    "The pricing is transparent, because secrecy only teaches customers to distrust the tag. On every product page the fabric share and the stitching share are written out separately, and prices hold steady through the season; flash sales and countdown timers are not how this atelier works.",
  ],
  principles: [
    { num: "01", title: "Limited production", text: "12 designs a season, 120 pieces of each. Finished designs are not repeated until the following season." },
    { num: "02", title: "Kashan fabric", text: "Bought directly from the Kashan weaving workshops, no middlemen; dyed with color-fast paste." },
    { num: "03", title: "Transparent pricing", text: "Fabric and stitching broken out on every product page; one steady price through the season." },
    { num: "04", title: "Repairable stitching", text: "Twin-stitched seams and an openable lining; first-year repairs are free at the atelier." },
  ],
  priceTable: {
    head: "A real example: the Two-Pocket Wool Coat",
    rows: [
      ["Fabric share — Kashan merino wool, 4 metres", 1290000],
      ["Stitching share — 11 hours of atelier work", 1190000],
    ] as Array<[string, number]>,
    note: "Packaging and shipping are not part of these two shares; delivery is billed separately, at the actual cost of post or courier.",
  },
  seasons: [
    { name: "Autumn 2024", note: "The first season — 12 designs, coats and linen" },
    { name: "Winter 2025", note: "8 designs reissued from autumn, 4 new knits" },
    { name: "Autumn 2025", note: "The current collection — 12 designs, 120 pieces of each" },
  ],
  quote: {
    text: "If we cannot re-price and re-explain a garment with the same fabric and the same stitching, we do not release the design.",
    cite: "Nasrin Avijeh, founder of the atelier",
  },
};

/* ---------- contact page ---------- */

export const contactPage = {
  head: "Contact & Guide",
  lead: "For sizing advice, a return or a first look at the fabrics, start here; you will get a short, clear answer.",
  topics: ["Orders & sizing", "Returns & exchanges", "Fabric & custom orders", "Something else"],
  returns: [
    {
      id: "return7",
      title: "The 7-day return",
      content:
        "From the day your parcel arrives you have 7 days to try the piece on. If the size or color is not right, send it back — no questions — and the full amount returns to the same account within 3 business days. There is only one condition: tags attached and the garment unwashed.",
    },
    {
      id: "swap",
      title: "Size exchange",
      content:
        "A size exchange is faster than a return: message us from your order panel or simply come by the atelier. If the new size is in stock it moves the same day, and the first round trip by post is on us.",
    },
    {
      id: "repair",
      title: "First-year repairs",
      content:
        "A loose button, an opened seam or a torn lining in the first year — bring it in and the atelier repairs it free of charge. A repair means the same seam with the same thread, not a cosmetic patch.",
    },
    {
      id: "care",
      title: "Caring for the fabric",
      content:
        "Wash linen cold and dry it in the shade; wool is dry-clean only and belongs folded, not hung. For the coats, one pass with a clothes brush each season doubles the life of the cloth.",
    },
  ],
};

/* ---------- page metadata ---------- */

export const pageMetaMap = {
  home: {
    title: "Twelve Designs Every Season",
    description: "The Avijeh clothing atelier; fabric from Kashan, sewn in Tehran, transparent pricing with fabric and stitching broken out.",
  },
  shop: {
    title: "The Shop — Autumn 2025",
    description: "Twelve autumn designs with category, color and price filters; limited production, 120 pieces of each.",
  },
  palta: {
    title: "Two-Pocket Wool Coat",
    description: "A Kashan wool coat with a plain collar and hidden pockets; full fabric-and-stitching cost breakdown and a size chart.",
  },
  pirahan: {
    title: "Open-Collar Linen Shirt",
    description: "Kashan linen, plant-dyed; composition, size chart and the fabric-and-stitching split.",
  },
  cart: {
    title: "Shopping Bag",
    description: "The Avijeh bag; edit quantities, apply the discount code and see the final amount.",
  },
  checkout: {
    title: "Checkout",
    description: "Three steps: details, shipping and a demo payment.",
  },
  brand: {
    title: "The Brand — How We Work",
    description: "Avijeh’s limited-run production, Kashan fabric and transparent pricing with fabric and stitching broken out.",
  },
  contact: {
    title: "Contact & Guide",
    description: "Sizing help, the 7-day return policy and the Avijeh atelier’s contact details in Tehran.",
  },
} as const;
