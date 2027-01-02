/* content.en.ts — all copy and data for Arian Motors (English tree).
 * All user-visible copy lives here; the EN JSX reads from this file.
 * Pure module (no client dependencies): read by both server pages and components.
 * Numbers and prices are identical to the Persian tree; years and dates are Gregorian. */

export const brand = {
  name: "Arian Motors",
  short: "Arian",
  tagline:
    "A used and imported car gallery on the Tehran–Karaj expressway; every car comes with a 180-point inspection sheet and a listed price.",
  since: 2013,
};

export const nav = [
  { href: "/en/arian-motors/", label: "Home" },
  { href: "/en/arian-motors/inventory/", label: "Inventory" },
  { href: "/en/arian-motors/khadamat/", label: "Services" },
  { href: "/en/arian-motors/trade/", label: "Trade-in" },
  { href: "/en/arian-motors/about/", label: "About us" },
];

export const contact = {
  address: "Karaj, Tehran–Karaj expressway, kilometre 12, car gallery complex, Plot 21",
  phone: "026-44876210",
  mobile: "0912-284-6053",
  email: "sales@arian-motors.ir",
  hours: "Saturday to Thursday, 9:00–19:00; Fridays 10:00–14:00",
};

export const pageMetaMap = {
  home: {
    title: "Arian Motors — buying and selling cars with a 180-point inspection sheet",
    description:
      "A used and imported car gallery on the Tehran–Karaj expressway; 21 display bays, a 180-checkpoint report for every car and a listed price.",
  },
  inventory: {
    title: "Arian Motors inventory — with 180-checkpoint reports",
    description:
      "The full list of cars in stock at Arian Motors with brand, year, mileage and price filters; a test sheet and a written price for every car.",
  },
  peugeot208: {
    title: "Peugeot 208 GT, 2023 — test sheet",
    description:
      "The full test sheet for the metallic black Peugeot 208 GT; technical specification table, 12 key checkpoints out of 180 and the service history.",
  },
  sportage: {
    title: "Kia Sportage, 2022 — test sheet",
    description:
      "The full test sheet for the pearl-white Kia Sportage; technical specification table, 12 key checkpoints out of 180 and the service history.",
  },
  khadamat: {
    title: "Arian Motors services — sales, trade-in, imports and insurance",
    description:
      "The Arian Motors service fee table: 180-point inspection, trade-in, custom import, comprehensive and third-party insurance, and short-term rental.",
  },
  trade: {
    title: "Trade-in and appraisal — Arian Motors",
    description:
      "A rule-based estimate of what the gallery will pay for your car based on model, year and mileage; transparent and backed by an in-house table.",
  },
  about: {
    title: "About Arian Motors — specialists and pricing policy",
    description:
      "21 display bays on the Tehran–Karaj expressway; engine, import and body-paint specialists and Arian Motors' transparent pricing policy.",
  },
  contact: {
    title: "Contact and test-drive booking — Arian Motors",
    description:
      "Book a test drive with a tracking code; address, phone and opening hours for Arian Motors on the Tehran–Karaj expressway.",
  },
} as const;

/* ---------- hero ---------- */

export const hero = {
  label: "Arian Motors — Tehran–Karaj expressway, kilometre 12",
  title: "Buying and selling used cars, with a 180-point inspection sheet.",
  lead:
    "21 display bays, a written price on every windscreen and a simple negotiation. Before a car goes on display it is fully inspected, and the report travels with the title.",
  stats: [
    { value: "21", label: "Active display bays" },
    { value: "180", label: "Checkpoints on every car" },
  ],
  image: {
    src: "/img/arian/hero-208.webp",
    alt: "Three-quarter view of the black Peugeot 208 GT on a display bay at Arian Motors",
    caption: "Bay 7 — Peugeot 208 GT, 2023 model",
  },
};

/* ---------- inventory ---------- */

export type Car = {
  id: string;
  name: string;
  brand: string;
  segment: string;
  year: number;
  km: number;
  price: number;
  fuel: string;
  gearbox: string;
  color: string;
  colorHex: string;
  engine: string;
  consumption: string;
  image: string;
  imageAlt: string;
  status: "Available" | "Reserved";
  blurb: string;
  href?: string;
};

export const cars: Car[] = [
  {
    id: "peugeot-208-gt",
    name: "Peugeot 208 GT",
    brand: "Peugeot",
    segment: "Hatchback",
    year: 2023,
    km: 28500,
    price: 1980000000,
    fuel: "Petrol",
    gearbox: "6-speed automatic",
    color: "Metallic black",
    colorHex: "#3a3e42",
    engine: "1.2-litre turbo, 3-cylinder",
    consumption: "5.9 L/100 km",
    image: "/img/arian/hero-208.webp",
    imageAlt: "Metallic black Peugeot 208 GT on a display bay",
    status: "Available",
    blurb: "Imported from France, one owner; the full 180-point report and dealer service history are attached.",
    href: "/en/arian-motors/inventory/peugeot-208-gt/",
  },
  {
    id: "kia-sportage",
    name: "Kia Sportage GL",
    brand: "Kia",
    segment: "Crossover",
    year: 2022,
    km: 46200,
    price: 2450000000,
    fuel: "Petrol",
    gearbox: "6-speed automatic",
    color: "Pearl white",
    colorHex: "#e8e6e0",
    engine: "2.0-litre, 4-cylinder",
    consumption: "8.2 L/100 km",
    image: "/img/arian/sportage.webp",
    imageAlt: "Pearl-white Kia Sportage in the gallery hall",
    status: "Available",
    blurb: "Imported from the UAE; sunroof, power seats and scheduled services logged in the service book.",
    href: "/en/arian-motors/inventory/kia-sportage/",
  },
  {
    id: "hyundai-tucson",
    name: "Hyundai Tucson GL",
    brand: "Hyundai",
    segment: "Crossover",
    year: 2021,
    km: 68900,
    price: 2180000000,
    fuel: "Petrol",
    gearbox: "6-speed automatic",
    color: "Titanium grey",
    colorHex: "#6e757c",
    engine: "2.0-litre, 4-cylinder",
    consumption: "8.5 L/100 km",
    image: "/img/arian/gallery-hall.webp",
    imageAlt: "Grey Hyundai Tucson in the Arian Motors gallery hall",
    status: "Available",
    blurb: "One owner, no structural paintwork; two minor front-bumper touch-ups are documented.",
  },
  {
    id: "toyota-c-hr",
    name: "Toyota C-HR Hybrid",
    brand: "Toyota",
    segment: "Compact crossover",
    year: 2020,
    km: 81500,
    price: 2120000000,
    fuel: "Hybrid",
    gearbox: "CVT automatic",
    color: "Silver",
    colorHex: "#b9bec4",
    engine: "1.8-litre hybrid, 4-cylinder",
    consumption: "4.8 L/100 km",
    image: "/img/arian/trade-yard.webp",
    imageAlt: "Silver Toyota C-HR in the gallery yard",
    status: "Available",
    blurb: "Low city consumption; the hybrid battery passed our inspection.",
  },
  {
    id: "chery-tiggo8-pro",
    name: "Chery Tiggo 8 Pro",
    brand: "Chery",
    segment: "7-seat SUV",
    year: 2023,
    km: 33400,
    price: 1830000000,
    fuel: "Petrol",
    gearbox: "DCT automatic",
    color: "Metallic brown",
    colorHex: "#5b4636",
    engine: "1.6-litre turbo, 4-cylinder",
    consumption: "7.4 L/100 km",
    image: "/img/arian/gallery-hall.webp",
    imageAlt: "Brown Chery Tiggo 8 Pro in the Arian Motors gallery hall",
    status: "Available",
    blurb: "Factory warranty still active; seven seats with a folding third row and two curtain airbags.",
  },
  {
    id: "peugeot-2008",
    name: "Peugeot 2008 Allure",
    brand: "Peugeot",
    segment: "Compact crossover",
    year: 2023,
    km: 39800,
    price: 1540000000,
    fuel: "Petrol",
    gearbox: "6-speed automatic",
    color: "Ice white",
    colorHex: "#dde2e6",
    engine: "1.2-litre turbo, 3-cylinder",
    consumption: "6.1 L/100 km",
    image: "/img/arian/interior-208.webp",
    imageAlt: "Cabin of the ice-white Peugeot 2008 on display at the gallery",
    status: "Reserved",
    blurb: "Reserved with a deposit; any cancellation will be announced on this page.",
  },
  {
    id: "changan-cs35-plus",
    name: "Changan CS35 Plus",
    brand: "Changan",
    segment: "Compact crossover",
    year: 2024,
    km: 12600,
    price: 1410000000,
    fuel: "Petrol",
    gearbox: "DCT automatic",
    color: "Gunmetal grey",
    colorHex: "#7a8288",
    engine: "1.5-litre, 4-cylinder",
    consumption: "6.9 L/100 km",
    image: "/img/arian/trade-yard.webp",
    imageAlt: "Grey Changan CS35 Plus in the gallery yard",
    status: "Available",
    blurb: "Very low mileage; factory warranty transfers through 2028.",
  },
  {
    id: "shahin-ex",
    name: "Saipa Shahin EX",
    brand: "Saipa",
    segment: "Sedan",
    year: 2024,
    km: 9200,
    price: 895000000,
    fuel: "Petrol",
    gearbox: "5-speed manual",
    color: "White",
    colorHex: "#e4e6e8",
    engine: "1.5-litre, 4-cylinder",
    consumption: "6.8 L/100 km",
    image: "/img/arian/gallery-hall.webp",
    imageAlt: "White Saipa Shahin on a display bay at the gallery",
    status: "Available",
    blurb: "A sensible second car or daily driver; clean title and insurance with no recorded fines.",
  },
];

export const featuredIds = ["peugeot-208-gt", "kia-sportage", "chery-tiggo8-pro"];

/* ---------- filters ---------- */

export type RangeOpt = { id: string; label: string; test: (v: number) => boolean };

export const kmRanges: RangeOpt[] = [
  { id: "all", label: "All mileage", test: () => true },
  { id: "k0", label: "Up to 30,000 km", test: (v) => v <= 30000 },
  { id: "k30", label: "30,000 to 60,000 km", test: (v) => v > 30000 && v <= 60000 },
  { id: "k60", label: "60,000 to 90,000 km", test: (v) => v > 60000 && v <= 90000 },
  { id: "k90", label: "Over 90,000 km", test: (v) => v > 90000 },
];

export const priceRanges: RangeOpt[] = [
  { id: "all", label: "All prices", test: () => true },
  { id: "p1", label: "Up to 1.5 billion Toman", test: (v) => v <= 1500000000 },
  { id: "p15", label: "1.5 to 2 billion", test: (v) => v > 1500000000 && v <= 2000000000 },
  { id: "p2", label: "2 to 2.5 billion", test: (v) => v > 2000000000 && v <= 2500000000 },
  { id: "p25", label: "Over 2.5 billion", test: (v) => v > 2500000000 },
];

export const sortOptions = [
  { id: "new", label: "Newest model year" },
  { id: "cheap", label: "Lowest price" },
  { id: "expensive", label: "Highest price" },
  { id: "km", label: "Lowest mileage" },
] as const;

export type SortId = (typeof sortOptions)[number]["id"];

/* ---------- car test sheets ---------- */

export type Ckpt = { item: string; state: "pass" | "warn"; note?: string };

export type ServiceRec = { date: string; km: string; what: string; where: string };

export type CarDetail = {
  id: string;
  name: string;
  brand: string;
  segment: string;
  year: number;
  km: number;
  price: number;
  fuel: string;
  gearbox: string;
  color: string;
  engine: string;
  consumption: string;
  status: "Available" | "Reserved";
  tagline: string;
  heroImage: { src: string; alt: string; caption: string };
  specs: Array<[string, string]>;
  ckptSummary: { pass: number; warn: number };
  ckpts: Ckpt[];
  serviceHistory: ServiceRec[];
  notes: string[];
  gallery: Array<{ src: string; alt: string; caption: string }>;
};

export const carDetails: Record<string, CarDetail> = {
  "peugeot-208-gt": {
    id: "peugeot-208-gt",
    name: "Peugeot 208 GT",
    brand: "Peugeot",
    segment: "5-door hatchback",
    year: 2023,
    km: 28500,
    price: 1980000000,
    fuel: "Petrol",
    gearbox: "6-speed automatic",
    color: "Metallic black (Perla Nera)",
    engine: "1.2-litre turbo, 3-cylinder",
    consumption: "5.9 L/100 km",
    status: "Available",
    tagline:
      "Imported from France with 28,500 km on the clock; factory paint, a complete service history and a 180-point report attached to the title.",
    heroImage: {
      src: "/img/arian/hero-208.webp",
      alt: "Three-quarter view of the black Peugeot 208 GT on a display bay at Arian Motors",
      caption: "Bay 7 — inspected 8 May 2025",
    },
    specs: [
      ["Model", "208 GT — 5-door hatchback"],
      ["Model year", "2023"],
      ["Mileage", "28,500 km"],
      ["Powertrain", "1.2-litre turbo, 3-cylinder (PureTech)"],
      ["Power", "130 hp at 5,500 rpm"],
      ["Torque", "230 Nm"],
      ["Gearbox", "6-speed automatic"],
      ["Fuel", "Petrol — 44-litre tank"],
      ["Combined consumption", "5.9 L/100 km"],
      ["Colour", "Metallic black (Perla Nera)"],
      ["Body condition", "Factory paint; gauge-checked at 24 points"],
      ["Title and plate", "Single-sheet title, personal national plate"],
      ["Warranty", "Import powertrain warranty until March 2026"],
      ["Equipment", "Panoramic sunroof, reversing camera, adaptive cruise control, power-folding mirrors"],
      ["Import origin", "France — cleared at Bushehr port"],
    ],
    ckptSummary: { pass: 172, warn: 8 },
    ckpts: [
      { item: "Body and factory paint", state: "pass", note: "Paint thickness measured at 24 points; no repaint." },
      { item: "Chassis structure and pillars", state: "pass", note: "No structural damage or non-factory welds." },
      { item: "Engine — cylinder compression and leaks", state: "pass", note: "Cylinder-to-cylinder compression spread under 5%." },
      { item: "Gearbox and clutch", state: "pass", note: "20 km road test; no slip." },
      { item: "Front suspension", state: "pass" },
      { item: "Rear suspension", state: "warn", note: "Slight play in the right rear shock bush; replacement recommended at the next service." },
      { item: "Brakes — pads and discs", state: "warn", note: "Front pads at 68%; replacement planned within the next 8,000 km." },
      { item: "Tyres and balancing", state: "pass", note: "Four tyres manufactured in 2023; tread depth above 7 mm." },
      { item: "Electrics, ECU and alarm", state: "pass", note: "No fault codes logged in the ECU scan." },
      { item: "Air conditioning, heater and washers", state: "pass" },
      { item: "Airbags and seat belts", state: "pass", note: "SRS circuits healthy and fault-free." },
      { item: "Oils, filters and fluids", state: "pass", note: "Full service completed at 26,400 km." },
    ],
    serviceHistory: [
      { date: "Jul 2023", km: "6,200 km", what: "First scheduled service: engine oil and filters", where: "Authorised Peugeot dealer, Tehran" },
      { date: "Feb 2024", km: "14,800 km", what: "Second scheduled service + ECU software update", where: "Authorised Peugeot dealer, Tehran" },
      { date: "Jul 2024", km: "26,400 km", what: "Third scheduled service: oil, air filter and tyre rotation", where: "Importer's authorised service centre" },
    ],
    notes: [
      "This car reached Arian Motors in April 2025. Before pricing, the full 180-point report was reviewed by an independent inspector and paint thickness was logged at 24 sensitive points; the result: factory paint with no repaint.",
      "Two items are flagged at warning level; both are wear items with no safety impact. The estimated replacement cost is printed on the test sheet and can be reflected in the price.",
    ],
    gallery: [
      { src: "/img/arian/hero-208.webp", alt: "Three-quarter view of the black Peugeot 208 GT", caption: "Three-quarter view — Bay 7" },
      { src: "/img/arian/interior-208.webp", alt: "208 GT cabin with the centre display", caption: "Cabin — 28,500 km" },
      { src: "/img/arian/gallery-hall.webp", alt: "Arian Motors showroom with cars on display bays", caption: "Showroom floor — bays 5 to 9" },
    ],
  },

  "kia-sportage": {
    id: "kia-sportage",
    name: "Kia Sportage GL",
    brand: "Kia",
    segment: "5-door crossover",
    year: 2022,
    km: 46200,
    price: 2450000000,
    fuel: "Petrol",
    gearbox: "6-speed automatic",
    color: "Pearl white",
    engine: "2.0-litre, 4-cylinder",
    consumption: "8.2 L/100 km",
    status: "Available",
    tagline:
      "Imported from the UAE with 46,200 km on the clock; scheduled services logged, sunroof and power seats, 180-point report attached.",
    heroImage: {
      src: "/img/arian/sportage.webp",
      alt: "Pearl-white Kia Sportage in the Arian Motors gallery hall",
      caption: "Bay 3 — inspected 23 May 2025",
    },
    specs: [
      ["Model", "Sportage GL — 5-door crossover"],
      ["Model year", "2022"],
      ["Mileage", "46,200 km"],
      ["Powertrain", "2.0-litre, 4-cylinder"],
      ["Power", "155 hp at 6,200 rpm"],
      ["Torque", "192 Nm"],
      ["Gearbox", "6-speed automatic"],
      ["Fuel", "Petrol — 54-litre tank"],
      ["Combined consumption", "8.2 L/100 km"],
      ["Colour", "Pearl white"],
      ["Body condition", "No structural damage; two minor front-bumper repaints documented"],
      ["Title and plate", "Single-sheet title, personal national plate"],
      ["Warranty", "Factory warranty until September 2025"],
      ["Equipment", "Sunroof, power seats with heating, front and rear parking sensors, automatic headlights"],
      ["Import origin", "UAE — cleared at Bushehr port"],
    ],
    ckptSummary: { pass: 168, warn: 12 },
    ckpts: [
      { item: "Body and factory paint", state: "pass", note: "Original body paint; the minor front-bumper repaint is documented in the sheet." },
      { item: "Chassis structure and pillars", state: "pass", note: "No structural damage; factory seam bolts untouched." },
      { item: "Engine — compression and leaks", state: "pass", note: "Even cylinder compression; no oil leaks." },
      { item: "Automatic transmission — gear changes", state: "pass", note: "20 km road test; no jerk on shifts." },
      { item: "Front suspension", state: "pass" },
      { item: "Rear suspension", state: "pass" },
      { item: "Brakes — pads and discs", state: "warn", note: "Rear pads at 71%; replacement recommended at the next service." },
      { item: "Tyres and balancing", state: "warn", note: "Tyre life roughly 75%; replace before a long road trip." },
      { item: "Sunroof and rails", state: "warn", note: "The sunroof mechanism needs periodic greasing." },
      { item: "Electrics and ECU", state: "pass", note: "Full scan with no logged faults." },
      { item: "Air conditioning, heater and power seats", state: "pass" },
      { item: "Airbags, belts and ISOFIX", state: "pass", note: "SRS circuits healthy; ISOFIX anchors at three seating positions." },
    ],
    serviceHistory: [
      { date: "Jun 2023", km: "9,400 km", what: "Second scheduled service + balancing and tyre pressures", where: "Kia dealer, Karaj" },
      { date: "Jan 2024", km: "24,100 km", what: "Automatic transmission fluid change", where: "Importer service centre" },
      { date: "May 2024", km: "38,500 km", what: "Fourth scheduled service: oil, filters and seal inspection", where: "Importer service centre" },
    ],
    notes: [
      "This Sportage is a fifth-generation import from the UAE. The service book has been stamped from day one and all three scheduled services were carried out on time.",
      "Three items are flagged at warning level; all three are wear items. The test sheet includes a cost estimate for each one, which is factored into the price negotiation.",
    ],
    gallery: [
      { src: "/img/arian/sportage.webp", alt: "Pearl-white Kia Sportage in the gallery hall", caption: "Showroom view — Bay 3" },
      { src: "/img/arian/gallery-hall.webp", alt: "Arian Motors showroom with cars on display", caption: "Showroom floor — bays 1 to 4" },
      { src: "/img/arian/workshop.webp", alt: "Car inspection on the gallery's inspection bay", caption: "180-point inspection on the service bay" },
    ],
  },
};

/* ---------- services ---------- */

export const services = [
  {
    title: "Sales and trade-in",
    text: "We buy your car outright on the day of the viewing, or swap it against gallery stock with both test sheets on the table.",
    fee: "Trade-in fee: 1.5% of the deal value",
  },
  {
    title: "Custom import",
    text: "From picking the model in the destination market to clearance and registration; a landed-cost report before every payment.",
    fee: "Flat fee: 95,000,000 Toman per order",
  },
  {
    title: "Insurance and inspection",
    text: "Comprehensive and third-party cover with selectable add-ons, plus an independent inspection of any car you are considering.",
    fee: "180-point inspection: 4,500,000 Toman",
  },
  {
    title: "Short-term rental",
    text: "Daily rental of gallery cars for an extended test or a trip; pickup and return at the gallery.",
    fee: "From 2,200,000 Toman per day",
  },
];

export const feeTable: Array<[string, string, string]> = [
  ["180-point inspection", "Written report + paint-thickness gauge at 24 points", "4,500,000 Toman"],
  ["Trade-in", "Deal fee, regardless of model", "1.5% of the deal value"],
  ["Custom import", "Flat fee; customs and freight billed separately and documented", "95,000,000 Toman"],
  ["Comprehensive cover", "Full cover with a 10% deductible", "From 28,000,000 Toman a year"],
  ["Third-party liability", "Base cover + passenger extension", "From 12,500,000 Toman a year"],
  ["Short-term rental", "Pickup and return at the gallery", "From 2,200,000 Toman a day"],
  ["Registration and title transfer", "Escorted through the traffic-police process", "3,000,000 Toman"],
];

/* ---------- trade-in (rule-based estimate) ---------- */

export const tradeYears = [2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018];

const TRADE_BASE: Record<string, number> = {
  "peugeot-208-gt": 1980000000,
  "kia-sportage": 2450000000,
  "hyundai-tucson": 2180000000,
  "toyota-c-hr": 2120000000,
  "chery-tiggo8-pro": 1830000000,
  "peugeot-2008": 1540000000,
  "changan-cs35-plus": 1410000000,
  "shahin-ex": 895000000,
};

export type TradeResult = {
  base: number;
  yearDropPct: number;
  kmAdjPct: number;
  low: number;
  high: number;
};

/** Deterministic, rule-based estimate of the acceptance range; based on model, year and mileage. */
export function estimateTrade(modelId: string, year: number, km: number): TradeResult | null {
  const base = TRADE_BASE[modelId];
  if (!base || !Number.isFinite(year) || !Number.isFinite(km)) return null;
  const age = Math.max(0, 2025 - year);
  const yearFactor = Math.max(0.45, 1 - 0.07 * age);
  const expectedKm = 8000 + age * 20000;
  let kmAdj = 0;
  if (km > expectedKm) {
    kmAdj = -Math.min(0.18, ((km - expectedKm) / 100000) * 0.015);
  } else if (km < expectedKm - 15000) {
    kmAdj = 0.03;
  }
  const mid = base * yearFactor * (1 + kmAdj);
  const round = (n: number) => Math.round(n / 10000000) * 10000000;
  const low = Math.max(round(mid * 0.94), 40000000);
  const high = Math.max(round(mid * 1.06), low + 20000000);
  return { base, yearDropPct: Math.round((1 - yearFactor) * 100), kmAdjPct: Math.round(kmAdj * 100), low, high };
}

/* ---------- about us ---------- */

export const experts = [
  {
    name: "Kaveh Arianmehr",
    role: "Founder, engine specialist",
    note: "19 years of technical appraisal on imported cars; certified for technical assessment by the Technical & Vocational Training Organization. His signature closes every car's test sheet.",
  },
  {
    name: "Sara Mousavi",
    role: "Import and clearance manager",
    note: "Clears shipments through Bushehr and Bandar Abbas ports; she delivers a landed-cost breakdown for every order before the first payment is due.",
  },
  {
    name: "Reza Samadi",
    role: "Body and paint specialist",
    note: "For every incoming car he measures paint thickness at more than 20 sensitive points and records the readings in the report.",
  },
];

export const pricingPolicy = [
  "Every car carries its price on the windscreen and on the test sheet; inspection and transfer costs sit inside that figure and are never added later.",
  "Negotiation stays simple: the gap between a buyer's offer and the listed price usually closes under 3%.",
  "Trade-in, insurance and import fees are separate and in writing; the invoice never blends them into the car's price.",
];

export const aboutStats = [
  { value: "21", label: "Display bays" },
  { value: "180", label: "Checkpoints per car" },
  { value: "2013", label: "Founded" },
];

/* ---------- process (home) ---------- */

export const steps = [
  {
    num: "01",
    title: "Walk-in viewing and test drive",
    text: "No appointment needed; the cars stay uncovered on their bays. Expressway test drives are arranged through the office.",
  },
  {
    num: "02",
    title: "180-point inspection",
    text: "Every car is fully inspected before it goes on display; the written report is attached to the title and can be read at the gallery.",
  },
  {
    num: "03",
    title: "A price in writing",
    text: "The price is printed on the windscreen and on the test sheet; inspection and transfer costs sit inside that number.",
  },
  {
    num: "04",
    title: "Transfer and handover",
    text: "Registration and title transfer within the same week; we stay with you until the plate and insurance are in hand.",
  },
];

/* ---------- test-drive booking ---------- */

export const driveSlots = ["9:00", "10:30", "12:00", "15:00", "16:30", "18:00"];

export const tradeNote = "This estimate is illustrative; the final figure is quoted after an in-person viewing and inspection.";

/* Latin-digit Toman formatter for the English tree. */
export const tomanEn = (n: number) => n.toLocaleString("en-US") + " Toman";
