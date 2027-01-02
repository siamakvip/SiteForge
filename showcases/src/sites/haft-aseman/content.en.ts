/* content.en.ts — all copy and data for Haft Aseman Realty (English tree).
 * Content lives only here; the EN JSX reads from this file.
 * All in-story numbers are identical to the Persian tree, in Latin digits;
 * Persian (Solar Hijri) years are mapped to Gregorian (1390 -> 2011, 1404 -> 2025).
 * Prices are in billion Toman with one decimal. */

export const brand = {
  name: "Haft Aseman Realty",
  short: "Haft Aseman",
  tagline: "Buying, selling and renting property in five north-Tehran districts; the price, on the table.",
  claim: "We put the price on the table — even when it costs us.",
  since: "2011",
  dealsLastYear: "37",
};

export const nav = [
  { href: "/en/haft-aseman/", label: "Home" },
  { href: "/en/haft-aseman/listings/", label: "Listings" },
  { href: "/en/haft-aseman/khadamat/", label: "Services" },
  { href: "/en/haft-aseman/rahnama/", label: "Guide" },
  { href: "/en/haft-aseman/about/", label: "About us" },
];

export const hero = {
  kick: "Two active offices in Elahiyeh and Saadatabad — since 2011",
  title: ["Buying and selling property in north Tehran,", "with the price on the table."],
  lead:
    "A family team with 14 years in the same five districts. For every property we write a price sheet: what pushes the number up, and what pulls it down — even when the final figure works against us.",
  image: { src: "/img/hafth/hero-villa.webp", alt: "Exterior of a duplex villa in Elahiyeh with its private yard" },
  caption: "On our current list — the Elahiyeh duplex villa",
  search: {
    title: "Property search",
    note: "Filters apply straight to the listings page.",
    submit: "Show results",
  },
};

/* ---------- Market index ---------- */

export type MarketCell = {
  region: string;
  metric: string;
  avg: string;
  delta: string;
  spark: number[];
};

export const marketIntro = {
  kick: "Market index",
  title: "Average price per square metre — our in-house estimate",
  note: "Updated for winter 2025/26 — our price sheets are built on this table.",
};

export const marketIndex: MarketCell[] = [
  { region: "Elahiyeh", metric: "per m²", avg: "240 million", delta: "+4.1%", spark: [102, 108, 111, 116] },
  { region: "Zafaraniyeh", metric: "per m²", avg: "210 million", delta: "+3.3%", spark: [98, 101, 106, 109] },
  { region: "Farmanieh", metric: "per m²", avg: "180 million", delta: "+2.8%", spark: [94, 97, 100, 103] },
  { region: "Saadatabad", metric: "per m²", avg: "155 million", delta: "+2.2%", spark: [90, 93, 95, 97] },
  { region: "Darband", metric: "per m²", avg: "145 million", delta: "+1.9%", spark: [88, 90, 92, 94] },
];

export const marketAside = {
  deals: "37",
  dealsLabel: "Deals closed last year",
  visits: "112",
  visitsLabel: "Viewings arranged per month",
};

/* ---------- Brand numbers ---------- */

export const stats = [
  { num: "14", label: "years working the same five districts" },
  { num: "37", label: "deals closed last year" },
  { num: "2", label: "active offices — Elahiyeh & Saadatabad" },
  { num: "100%", label: "an itemised price sheet for every listing" },
];

/* ---------- Listings ---------- */

export type ListingType = "Apartment" | "Villa" | "Penthouse" | "Loft";

export type Listing = {
  id: string;
  title: string;
  region: string;
  type: ListingType;
  meter: number;
  rooms: number;
  floor: string;
  builtYear: string;
  price: number; // billion Toman
  perMeter: string;
  image: string;
  imageAlt: string;
  highlights: string[];
  blurb: string;
  isNew?: boolean;
};

export const listings: Listing[] = [
  {
    id: "vilaye-elahieh",
    title: "Elahiyeh Duplex Villa",
    region: "Elahiyeh",
    type: "Villa",
    meter: 380,
    rooms: 5,
    floor: "Two storeys",
    builtYear: "2017",
    price: 89.5,
    perMeter: "235 million/m²",
    image: "/img/hafth/hero-villa.webp",
    imageAlt: "Exterior of the Elahiyeh duplex villa with its private yard",
    highlights: ["Private yard", "Pool & sauna", "Single-sheet deed"],
    blurb: "A 380 m² home on a 450 m² lot, south-facing, with an itemised price sheet.",
    isNew: true,
  },
  {
    id: "aparteman-saadatabad",
    title: "Saadatabad Apartment, Block 6",
    region: "Saadatabad",
    type: "Apartment",
    meter: 165,
    rooms: 3,
    floor: "4 of 8",
    builtYear: "2020",
    price: 25.4,
    perMeter: "154 million/m²",
    image: "/img/hafth/prop-apart.webp",
    imageAlt: "Living room of the Saadatabad apartment with a south-facing window and open kitchen",
    highlights: ["Southern light", "Elevator", "Concierge lobby"],
    blurb: "Three bedrooms on a mid floor; flooring renewed and the kitchen replaced in 2024.",
  },
  {
    id: "penthaos-zaafaranieh",
    title: "Zafaraniyeh Penthouse",
    region: "Zafaraniyeh",
    type: "Penthouse",
    meter: 240,
    rooms: 4,
    floor: "10 of 10",
    builtYear: "2022",
    price: 52.8,
    perMeter: "220 million/m²",
    image: "/img/hafth/prop-penthouse.webp",
    imageAlt: "The Zafaraniyeh penthouse with its terrace and northern exposure",
    highlights: ["40 m² terrace", "Two parking spaces", "Dual aspect"],
    blurb: "Top floor with open views to the north; mechanical installations completed in 2024.",
  },
  {
    id: "loft-farmanieh",
    title: "Farmanieh Duplex Loft",
    region: "Farmanieh",
    type: "Loft",
    meter: 95,
    rooms: 2,
    floor: "3 of 5",
    builtYear: "2024",
    price: 16.9,
    perMeter: "178 million/m²",
    image: "/img/hafth/prop-loft.webp",
    imageAlt: "The Farmanieh duplex loft with high ceilings and a skylight",
    highlights: ["4.5 m ceilings", "Immediate handover", "Brand-new"],
    blurb: "Built in 2024 and never occupied; a fit for a first purchase or a small office.",
    isNew: true,
  },
  {
    id: "vila-darband",
    title: "Darband Villa, end of Golha Street",
    region: "Darband",
    type: "Villa",
    meter: 310,
    rooms: 4,
    floor: "Two storeys",
    builtYear: "2010",
    price: 46.2,
    perMeter: "149 million/m²",
    image: "/img/hafth/hero-villa.webp",
    imageAlt: "The Darband villa with a terraced yard and mountain view",
    highlights: ["200 m² yard", "Mountain views", "Independent access"],
    blurb: "An older but sound structure; our assessment assumes a kitchen and bathroom refresh.",
  },
  {
    id: "aparteman-elahieh",
    title: "Elahiyeh Apartment, Sheykh Bahaei",
    region: "Elahiyeh",
    type: "Apartment",
    meter: 128,
    rooms: 2,
    floor: "7 of 9",
    builtYear: "2021",
    price: 27.6,
    perMeter: "216 million/m²",
    image: "/img/hafth/prop-apart.webp",
    imageAlt: "The Elahiyeh apartment with a full-glass façade and city view",
    highlights: ["Full-glass façade", "Third parking space", "Standby generator"],
    blurb: "A two-bed on an upper floor; priced against comparable sales on the same street.",
  },
];

/* ---------- Filters ---------- */

export const regions = ["Elahiyeh", "Saadatabad", "Zafaraniyeh", "Farmanieh", "Darband"] as const;

export const typeOptions = ["Apartment", "Villa", "Penthouse", "Loft"] as const;

export const budgetOptions = [
  { v: "all", label: "All budgets" },
  { v: "b20", label: "Up to 20 billion Toman" },
  { v: "b2040", label: "20–40 billion Toman" },
  { v: "b4060", label: "40–60 billion Toman" },
  { v: "a60", label: "Above 60 billion Toman" },
] as const;

export function inBudget(price: number, b: string): boolean {
  switch (b) {
    case "b20":
      return price < 20;
    case "b2040":
      return price >= 20 && price < 40;
    case "b4060":
      return price >= 40 && price < 60;
    case "a60":
      return price >= 60;
    default:
      return true;
  }
}

export const roomOptions = [
  { v: "all", label: "All bedrooms" },
  { v: "r2", label: "2-bed" },
  { v: "r3", label: "3-bed" },
  { v: "r4p", label: "4-bed and up" },
] as const;

export const sortOptions = [
  { v: "new", label: "Newest" },
  { v: "cheap", label: "Lowest price" },
  { v: "dear", label: "Highest price" },
  { v: "big", label: "Largest area" },
] as const;

/* ---------- Featured listing details ---------- */

export type PriceNoteRow = { label: string; amount: string };
export type Photo = { src: string; alt: string; caption: string };

export type ListingDetail = {
  listing: Listing;
  intro: string[];
  specs: Array<[string, string]>;
  note: { title: string; text: string; rows: PriceNoteRow[]; total: string };
  neighborhood: string;
  gallery: Photo[];
};

export const listingDetails: Record<string, ListingDetail> = {
  "vilaye-elahieh": {
    listing: listings[0],
    intro: [
      "A two-storey, south-facing villa on Aref Street: 380 m² of building on a 450 m² lot, with a yard whose northern wing holds an enclosed pool and sauna. Built in 2017, with the heating and cooling system fully rebuilt in 2023.",
      "The current owner has lived here since 2019 and the single-sheet deed is ready for transfer. Our appraiser rates the upkeep as good; the only deduction on the price sheet covers repainting the yard-side façade.",
    ],
    specs: [
      ["Built area", "380 m²"],
      ["Land area", "450 m²"],
      ["Bedrooms", "5"],
      ["Storeys", "2"],
      ["Year built", "2017"],
      ["Bathrooms", "3 (2 Western, 1 Iranian)"],
      ["Parking", "3 covered + 2 guest"],
      ["Storage", "12 m²"],
      ["Pool & sauna", "Yes — enclosed"],
      ["Yard aspect", "South"],
      ["Deed", "Single-sheet — ready to transfer"],
    ],
    note: {
      title: "The price sheet for this villa",
      text: "The final number is the sum of these four lines; we hand you the same sheet at the viewing.",
      rows: [
        { label: "Base for the 380 m² structure", amount: "84.0" },
        { label: "Addition for the yard, pool and sauna", amount: "+4.2" },
        { label: "Addition for southern light and dual access", amount: "+1.6" },
        { label: "Deduction for repainting the yard façade", amount: "−0.3" },
      ],
      total: "89.5",
    },
    neighborhood:
      "Elahiyeh sits on the northern edge of Zafaraniyeh; what sets it apart is the width of its streets and a higher share of standalone houses. Aref and Pirouzan reach Velenjak and Seyed Khandan easily, and the district's small retail strips cover day-to-day needs. Building density here is lower than Zafaraniyeh's — exactly why villa buyers target this pocket.",
    gallery: [
      { src: "/img/hafth/hero-villa.webp", alt: "Exterior of the Elahiyeh villa with its private yard", caption: "North face — main entrance and yard" },
      { src: "/img/hafth/prop-penthouse.webp", alt: "Ground-floor living room of the villa with southern light", caption: "Ground-floor living room — full-height south windows" },
      { src: "/img/hafth/prop-loft.webp", alt: "The villa's open kitchen with a centre island", caption: "Kitchen — refurbished in 2023" },
      { src: "/img/hafth/prop-apart.webp", alt: "One of the bedrooms on the villa's upper floor", caption: "Main bedroom — upper floor" },
    ],
  },
  "aparteman-saadatabad": {
    listing: listings[1],
    intro: [
      "A 165 m² three-bedroom unit in Block 6 of Saadatabad, fourth floor of eight, with an elevator. Built in 2020; flooring was renewed and the kitchen fully replaced in 2024.",
      "The unit faces south and the living-room window opens onto the complex courtyard. The owner is selling to move to west Tehran, and the deed is being prepared for a quick transfer.",
    ],
    specs: [
      ["Area", "165 m²"],
      ["Bedrooms", "3"],
      ["Floor", "4 of 8"],
      ["Year built", "2020"],
      ["Bathrooms", "2 Western"],
      ["Elevator", "Yes"],
      ["Parking", "1 covered + 1 guest"],
      ["Storage", "6 m²"],
      ["Outlook", "Southern"],
      ["Deed", "Single-sheet — transfer in progress"],
    ],
    note: {
      title: "The price sheet for this unit",
      text: "The base price comes from comparable deals in the same block; deductions and additions are listed separately.",
      rows: [
        { label: "Base for the 165 m² unit in Block 6", amount: "25.3" },
        { label: "Addition for southern light and a mid floor", amount: "+0.8" },
        { label: "Deduction for the courtyard-facing side", amount: "−0.5" },
        { label: "Deduction for needing a repaint", amount: "−0.2" },
      ],
      total: "25.4",
    },
    neighborhood:
      "Saadatabad is the most complete district on this list for daily services; schools, a clinic and Kaj Park all sit within a few minutes of Block 6. The per-metre price here runs below Elahiyeh, which is why its rental market is busier. Evening traffic on Allameh Shomali is the one point we remind buyers about at viewings.",
    gallery: [
      { src: "/img/hafth/prop-apart.webp", alt: "Living room and open kitchen of the Saadatabad unit", caption: "Living room — southern light" },
      { src: "/img/hafth/prop-penthouse.webp", alt: "The unit's master bedroom with balcony access", caption: "Master bedroom — balcony access" },
      { src: "/img/hafth/prop-loft.webp", alt: "Entrance hallway and stairwell of the unit", caption: "Entrance — flooring renewed in 2024" },
      { src: "/img/hafth/hero-villa.webp", alt: "Courtyard and green space of the Saadatabad complex", caption: "Complex courtyard — children's play area" },
    ],
  },
};

export const listingsIntro = {
  kick: "Listings",
  title: "The Haft Aseman listings",
  lead:
    "Elahiyeh, Saadatabad, Zafaraniyeh, Farmanieh and Darband; every price carries one decimal and breaks down line by line in each property's price sheet.",
};

/* ---------- Home listings strip ---------- */

export const homeFeatured = {
  kick: "Active listings",
  title: "Four properties from the current list",
  link: "All listings & filters",
};

export const serviceTeasers = [
  {
    title: "Buying & selling",
    text: "A short list with a price sheet, and one dedicated advisor from the first meeting to the notary.",
  },
  {
    title: "Deposits & lettings",
    text: "Our standard contract, document checks on both sides, and a written handover of the unit.",
  },
  {
    title: "Valuation & pricing",
    text: "A written report within 48 hours, built on comparable sales in the same district.",
  },
  {
    title: "Property management",
    text: "Charges, routine repairs and a monthly report for owners who can't chase the building themselves.",
  },
];

/* ---------- Services ---------- */

export type Service = {
  id: string;
  title: string;
  intro: string;
  steps: Array<{ t: string; d: string }>;
  note: string;
};

export const services: Service[] = [
  {
    id: "kharid-foroosh",
    title: "Buying & selling",
    intro:
      "From the first meeting to the notary, one advisor stays with you. We don't push only our own inventory; if nothing in the market fits, we say so honestly and wait.",
    steps: [
      { t: "Needs meeting", d: "At the office or by phone; we write down your real budget and priorities." },
      { t: "Short list", d: "At most five properties that fit the budget, each with its own price sheet." },
      { t: "Viewing & assessment", d: "At every viewing we read the price sheet — and the property's shortcomings — aloud as well." },
      { t: "Negotiation to the notary", d: "A written promise agreement, a deed review, and attendance until the transfer is complete." },
    ],
    note: "The buying & selling commission is half a percent, paid only after the deal is registered.",
  },
  {
    id: "rahn-ejare",
    title: "Deposits & lettings",
    intro:
      "We write the standard contract ourselves and check both parties' documents before the meeting. Move-out and handover are done against a written statement of condition.",
    steps: [
      { t: "Document checks", d: "Tenant and owner vetted before the meeting; no hidden fees." },
      { t: "Standard contract", d: "Move-out terms, repairs and building charges are written into the contract from day one." },
      { t: "Written handover", d: "Meter readings and existing defects recorded in two copies." },
    ],
    note: "The rental commission is one third of one month's rent, from each side, after the contract is signed.",
  },
  {
    id: "arzyabi",
    title: "Valuation & pricing",
    intro:
      "If you need a defensible number for a sale or an inheritance split, our appraiser delivers a written report built on comparable district sales — not a number over the phone.",
    steps: [
      { t: "Appraiser visit", d: "About an hour on site; size, building age and defects are all recorded." },
      { t: "Sales comparison", d: "The benchmark is real transactions in the same district over the past twelve months." },
      { t: "Written report", d: "A 48-hour report with a price range and the reasoning behind every line." },
    ],
    note: "A written valuation is a flat 12 million Toman and is not tied to any deal.",
  },
  {
    id: "modiriat",
    title: "Property management",
    intro:
      "For owners who can't follow up on the building themselves: collecting charges, administrative repairs and a monthly report on the unit and its tenant.",
    steps: [
      { t: "Management contract", d: "The scope of authority and the repair-spending cap are fixed up front." },
      { t: "Day-to-day running", d: "Charges, insurance and small repairs handled without calling the owner." },
      { t: "Monthly report", d: "A one-page note at each month's end: expenses, occupancy, inspection points." },
    ],
    note: "Monthly management fees start from 4 million Toman, depending on size and unit count.",
  },
];

export const feeTable: Array<[string, string]> = [
  ["Buying & selling property", "Half a percent of the deal value, from each side — after closing"],
  ["Deposits & lettings", "One third of one month's rent, from each side — after signing"],
  ["Written valuation", "A flat 12 million Toman — independent of any deal"],
  ["Property management", "From 4 million Toman per month — depending on size"],
];

/* ---------- Buyer's guide ---------- */

export const guideIntro = {
  kick: "Buyer's guide",
  title: "Read this page before you sign",
  lead:
    "Buying property in Tehran is a months-long process; this page is the same walk-through we give every client in the first meeting — the steps and the costs.",
};

export const calcInfo = {
  title: "Mortgage installment calculator",
  lead: "Set the loan amount and the term; the monthly installment is computed at a fixed 23% annual rate.",
  note:
    "This is an assumption: the 23% annual rate and the bank-style math on this page are for demonstration. Real rates and loan caps depend on the lending scheme, your work record and the bank; the number here is for relative comparison, not a contract.",
};

export const buySteps = [
  {
    t: "Write down a real budget",
    d: "Bring your cash, your loan cap and the side costs onto one sheet. Side costs in Tehran usually run 4–7% of the deal value; if you don't budget for them from the start, you run short halfway through.",
  },
  {
    t: "Filter hard, see few",
    d: "See at most four properties a day; any more and the numbers blur together. Get the price sheet for each one here and jot its shortcomings down next to it.",
  },
  {
    t: "Check the deed before the preliminary agreement",
    d: "Verify the deed status, building debts and any liens at the deed registry or with our own expert. Sign the preliminary agreement only after that, and hand over the deposit against a written receipt — never cash with no paper.",
  },
  {
    t: "Pay at the notary, not before",
    d: "The main amount moves at the notary session, together with the deed transfer. Any contract that asks for the main payment earlier deserves extra scrutiny.",
  },
  {
    t: "Put the handover in writing",
    d: "Record the electricity, gas and water meters, existing defects and leftover furniture in a statement of condition. We stay answerable for the deed and the handover for a full year after the deal.",
  },
];

export const sideCosts: Array<[string, string]> = [
  ["Transfer tax", "0.5% of the deal value — paid by the seller"],
  ["Construction levy (ejrat-e sakht)", "Roughly 100,000–180,000 Toman per m² in District 23 — paid by the buyer"],
  ["Agent commission", "Half a percent per side — full table on the services page"],
  ["Notary and deed costs", "Around 3–5 million Toman, depending on the deed type"],
];

/* ---------- About us ---------- */

export const aboutStory = [
  "Haft Aseman started in 2011, in one small room above a shop in Elahiyeh; after seven years appraising for an insurance company, Sohrab Asemani decided to build an agency that writes the price down from the start. Three years later the Saadatabad office opened under the same rule.",
  "We work only in five north-Tehran districts: Elahiyeh, Saadatabad, Zafaraniyeh, Farmanieh and Darband. The reason is simple: to price correctly you have to know the deals on those few streets by heart, not guess across a whole city.",
  "We have been through several slides and surges; in the 2021 downturn our price sheets came in lower than sellers hoped and we lost some deals. That same rule is why clients from 2011 still come back.",
];

export const advisors = [
  {
    name: "Sohrab Asemani",
    role: "Founder, senior advisor",
    note: "14 years in these five districts; before that, seven years of property risk appraisal in insurance.",
    initial: "S",
  },
  {
    name: "Nazanin Farhadi",
    role: "Manager, Saadatabad office",
    note: "Specialist in deposits and lettings; she wrote our standard contracts and keeps them up to date.",
    initial: "N",
  },
  {
    name: "Kaveh Rastegar",
    role: "Valuation specialist",
    note: "The backbone of our price sheets; he refreshes the comparable-sales set every month.",
    initial: "K",
  },
  {
    name: "Mina Samimi",
    role: "Documents specialist",
    note: "Deeds and the notary; the same person who still answers your phone after the deal.",
    initial: "M",
  },
];

export const ethics = [
  "Every property's price is written down line by line; if something is hidden from us, we take no commission on that deal.",
  "We never offer a client a property we wouldn't buy ourselves.",
  "We meet both sides of a deal in one session; no hidden middlemen and no anonymous calls.",
  "A property is shown to at most two groups a day; a viewing must not turn into a bidding scrum.",
  "For a full year after the deal we remain answerable to both sides for the deed and the handover.",
];

/* ---------- Contact ---------- */

export type Office = {
  name: string;
  manager: string;
  address: string;
  phone: string;
  hours: string;
  area: string;
};

export const offices: Office[] = [
  {
    name: "Elahiyeh office",
    manager: "Sohrab Asemani",
    address: "Tehran, Elahiyeh, Aref St., corner of Simin Alley, No. 12, 2nd floor",
    phone: "021-22408530",
    hours: "Saturday to Thursday, 9:00–19:00",
    area: "Covering Elahiyeh, Zafaraniyeh and Farmanieh",
  },
  {
    name: "Saadatabad office",
    manager: "Nazanin Farhadi",
    address: "Tehran, Saadatabad, Kaj Sq., Allameh Shomali St., No. 48",
    phone: "021-22364217",
    hours: "Saturday to Thursday, 9:00–19:00",
    area: "Covering Saadatabad, Shahrak-e Gharb and Darband",
  },
];

export const contactIntro = {
  kick: "Contact",
  title: "Call, or drop in",
  lead:
    "To arrange a viewing or get your own property valued, fill in the form or call one of the two offices directly. Form replies come within one business day.",
};

export const formTopics = ["Buying a property", "Selling a property", "Deposit & rental", "Price valuation", "Other"] as const;

/* ---------- Viewings ---------- */

export const visitSlots = ["10:30–11:30", "12:00–13:00", "16:00–17:00", "18:00–19:00"] as const;

/* ---------- English money helper (mirrors the Persian tree's `toman`) ---------- */

export const tomanEn = (n: number) => n.toLocaleString("en-US") + " Toman";

/* ---------- Helper for the sparkline (pure, works on the server too) ---------- */

export function sparkPoints(values: number[], w = 96, h = 28): string {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  return values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * w;
      const y = h - 2 - ((v - min) / span) * (h - 6);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

/* ---------- Page metadata (all 8 pages) ---------- */

export const pageMetaMap = {
  home: {
    title: "Haft Aseman Realty | Buying and selling property in north Tehran",
    description:
      "A family real-estate group with two offices in Elahiyeh and Saadatabad; a transparent listings index with an itemised price sheet for every property.",
  },
  listings: {
    title: "Listings | Haft Aseman Realty",
    description:
      "The Haft Aseman listings — Elahiyeh, Saadatabad, Zafaraniyeh; filter by district, budget, bedrooms and property type, with sorting.",
  },
  listingElahieh: {
    title: "Elahiyeh Duplex Villa | Haft Aseman Realty",
    description:
      "A 380 m² five-bedroom villa in Elahiyeh; itemised price sheet, full specification table and viewing booking with a tracking code.",
  },
  listingSaadatabad: {
    title: "Saadatabad Apartment, Block 6 | Haft Aseman Realty",
    description:
      "A 165 m² three-bedroom apartment in Saadatabad; itemised pricing, full specification table and viewing booking with a tracking code.",
  },
  services: {
    title: "Services | Haft Aseman Realty",
    description:
      "Buying and selling, deposits and lettings, written valuations and property management in north Tehran; with a transparent fee table.",
  },
  guide: {
    title: "Buyer's guide | Haft Aseman Realty",
    description:
      "The steps of buying property in Tehran, the side costs of a deal, and an installment calculator with an assumed 23% rate and a balance chart.",
  },
  about: {
    title: "About us | Haft Aseman Realty",
    description:
      "The Haft Aseman Realty group; 14 years in five north-Tehran districts, four dedicated advisors and a written code of ethics.",
  },
  contact: {
    title: "Contact & offices | Haft Aseman Realty",
    description:
      "Haft Aseman Realty offices in Elahiyeh and Saadatabad; phone, opening hours and a contact form with a tracking code.",
  },
} as const;
