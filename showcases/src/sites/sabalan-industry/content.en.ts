/* content.en.ts — all copy and data for Sabalan Industry, English tree.
 * Translated mirror of content.ts; all user-visible copy lives here and the EN
 * JSX reads from this file. Model codes (MBR-220 and friends) stay Latin and
 * mono; all figures are Latin digits. Solar Hijri years are given in Gregorian.
 * Numbers match the Persian tree exactly. */

export const brand = {
  name: "Sabalan Industry",
  tagline: "Packaging and conveyor machinery manufacturer, Sabalan Industrial Park",
  since: 1999,
  years: 26,
};

export const nav = [
  { href: "/en/sabalan-industry/", label: "Home" },
  { href: "/en/sabalan-industry/products/", label: "Machinery" },
  { href: "/en/sabalan-industry/tavanmandi/", label: "Capabilities" },
  { href: "/en/sabalan-industry/projects/", label: "Projects" },
  { href: "/en/sabalan-industry/about/", label: "The factory" },
  { href: "/en/sabalan-industry/contact/", label: "Inquiry" },
];

/* ---------- Home ---------- */

export const hero = {
  title: ["Packaging machines and conveyors", "for lines that must not stop."],
  lead:
    "We have been building machinery at Sabalan Industrial Park since 1999: mechanical design, welding, power panels and control programs, all under our own 2,400 m² roof. After installation we stay behind the line — scheduled service and spare parts are part of the contract.",
  meta: ["26 years of experience", "140 lines installed", "12 mobile service crews"],
  modelStrip: "MBR-220 · MBR-140 · NM-40 · NB-65 · ST-25 · TR-90",
  image: { src: "/img/sabalan/hero-line.webp", alt: "A wrapping and conveyor line on the assembly floor of the Sabalan Industry factory" },
  caption: "Assembly hall, Sabalan Industrial Park",
};

export const stats = [
  { n: "26", t: "years of building and service" },
  { n: "140", t: "lines installed in customer plants" },
  { n: "68", t: "factory employees" },
  { n: "18", t: "months of base machine warranty" },
];

export type Machine = {
  code: string;
  name: string;
  cat: "Packaging" | "Conveying" | "Palletizing & transfer";
  industry: string;
  capLabel: string;
  capBucket: "Low" | "Medium" | "High";
  img?: string;
  imgAlt?: string;
  href?: string;
};

export const machines: Machine[] = [
  {
    code: "MBR-220",
    name: "Four-side-seal rotary wrapper",
    cat: "Packaging",
    industry: "Confectionery",
    capLabel: "120–220 packs per minute",
    capBucket: "High",
    img: "/img/sabalan/mbr220.webp",
    imgAlt: "MBR-220 rotary wrapping machine on a biscuit production line",
    href: "/en/sabalan-industry/products/mashin-bastebandi-rotary/",
  },
  {
    code: "MBR-140",
    name: "Two-seal rotary wrapper",
    cat: "Packaging",
    industry: "Food",
    capLabel: "60–140 packs per minute",
    capBucket: "Medium",
  },
  {
    code: "NM-40",
    name: "Modular belt conveyor, 400 mm",
    cat: "Conveying",
    industry: "Pharmaceutical",
    capLabel: "up to 12 m/min",
    capBucket: "Medium",
    img: "/img/sabalan/nm40.webp",
    imgAlt: "NM-40 modular belt conveyor with a polypropylene belt on the factory floor",
    href: "/en/sabalan-industry/products/nam-naghaleh-modular/",
  },
  {
    code: "NB-65",
    name: "Slider-bed belt conveyor",
    cat: "Conveying",
    industry: "Beverage",
    capLabel: "up to 8 m/min",
    capBucket: "Low",
  },
  {
    code: "ST-25",
    name: "Automatic four-way palletizer",
    cat: "Palletizing & transfer",
    industry: "Dairy",
    capLabel: "25 pallets per hour",
    capBucket: "Medium",
  },
  {
    code: "TR-90",
    name: "Heavy-duty chain transfer platform",
    cat: "Palletizing & transfer",
    industry: "Food",
    capLabel: "900 kg per pallet",
    capBucket: "High",
  },
];

export const machineCats = ["All categories", "Packaging", "Conveying", "Palletizing & transfer"] as const;
export const machineIndustries = ["All industries", "Food", "Confectionery", "Pharmaceutical", "Dairy", "Beverage"] as const;
export const machineBuckets = ["All capacities", "Low", "Medium", "High"] as const;

export const machineIndexNote =
  "Full spec sheets are on the site for the MBR-220 and NM-40; for the rest, specifications and drawings are sent with the inquiry reply.";

/* ---------- MBR-220 spec sheet ---------- */

export const mbr220 = {
  code: "MBR-220",
  name: "Four-side-seal rotary packaging machine",
  img: "/img/sabalan/mbr220.webp",
  imgAlt: "MBR-220 rotary packaging machine with an HMI touchscreen",
  summary:
    "Rotary wrapping for shape-stable products such as biscuits, wafers and enrobed chocolate; duplex film with a four-side seal, at up to 220 packs per minute.",
  intro: [
    "The machine has been in our production program since 2020 and has been revised through four generations to date. The welded, fully machined frame is fabricated in our own shop, and the film unwind stand adjusts in place; to change products, the operator recalls a recipe from the HMI and pack length is changed with a quick-change gear set.",
    "Installation needs only a simple foundation, and the machine's current draw is measured during trial running and recorded on the handover sheet. Operator training takes place in the same week as commissioning, and the customer receives the Persian manual together with a table of common faults.",
  ],
  specs: [
    ["Model", "MBR-220"],
    ["Machine dimensions (L × W × H)", "4,200 × 950 × 1,650 mm"],
    ["Net weight", "950 kg"],
    ["Capacity", "120–220 packs per minute, depending on product length"],
    ["Pack length", "60–320 mm"],
    ["Film width", "up to 450 mm"],
    ["Film roll diameter", "up to 320 mm"],
    ["Installed power", "3.5 kW — 380 V three-phase"],
    ["Shop air", "6 bar, 200 L/min"],
    ["Control system", "PLC with a 7-inch touchscreen HMI and recipe manager"],
    ["Warranty", "18 months on machine and parts + 5 years of after-sales service"],
  ] as Array<[string, string]>,
  consumablesHead: ["Part", "Recommended replacement interval", "Part code"],
  consumables: [
    ["Bottom sealing heater element", "Inspect every 6 months", "SB-P-1014"],
    ["Centrifugal cutting blade", "Replace every 8–12 months", "SB-P-1027"],
    ["Indexing pad", "Inspect every 3 months", "SB-P-1043"],
    ["Film pull belt", "Replace every 12 months", "SB-P-1061"],
    ["Air regulator filter", "Replace every 2 months", "SB-P-1008"],
  ] as Array<[string, string, string]>,
  warranty:
    "The warranty covers part failures under normal operation. Replacement intervals for consumables depend on the film type and running hours; under a scheduled service contract, an inspection is carried out every three months and a condition sheet is signed on each visit.",
};

/* ---------- NM-40 spec sheet ---------- */

export const nm40 = {
  code: "NM-40",
  name: "Modular belt conveyor, 400 mm",
  img: "/img/sabalan/nm40.webp",
  imgAlt: "NM-40 modular belt conveyor with adjustable legs",
  summary:
    "A polypropylene modular belt for moving delicate products and ready packs; three-metre modules that join up to 24 m per line.",
  intro: [
    "The modular version replaced our earlier one-piece belts in 2024. Each module carries height-adjustable legs and an independent drive; if the line changes later, one or two modules are repositioned and the whole belt is not thrown away. The belt has welded edges and produces no dust in contact with tablets or blister packs.",
    "For pharmaceutical work, guarding and stainless-steel cladding are fitted as standard, and discharge slopes are checked with the client on the layout drawing. Speed is set from 0.5 to 12 m/min with an inverter and is interlocked with the upstream line PLC.",
  ],
  specs: [
    ["Model", "NM-40"],
    ["Effective width", "400 mm"],
    ["Module length", "3,000 mm — up to 24 m per line"],
    ["Speed", "0.5–12 m/min, inverter-controlled"],
    ["Allowable load", "up to 40 kg per metre"],
    ["Belt material", "modular polypropylene, welded edge"],
    ["Leg height", "850–1,000 mm, adjustable"],
    ["Drive motor", "0.75 kW geared motor per 8 modules"],
    ["Installed power", "0.75 kW — 380 V three-phase"],
    ["Operating temperature", "−10 to +80 °C"],
    ["Warranty", "12 months on structure and drive + scheduled service contract"],
  ] as Array<[string, string]>,
  consumablesHead: ["Part", "Recommended replacement interval", "Part code"],
  consumables: [
    ["Modular belt links", "Inspect every 3 months, based on wear", "SB-C-2011"],
    ["End roller bearings", "Replace every 12 months", "SB-C-2032"],
    ["Drive chain", "Replace every 18 months", "SB-C-2045"],
    ["Module connector pin", "Inspect every 6 months", "SB-C-2018"],
  ] as Array<[string, string, string]>,
  warranty:
    "The leg structure and drives carry a 12-month warranty; the modular belt is treated as a consumable, depending on the product handled. Each part's code is stamped on the body so spare-part orders are placed without ambiguity.",
};

/* ---------- Capabilities ---------- */

export const capabilities = [
  {
    title: "Line design",
    text: "Hall layout based on your product and target capacity; a 2D drawing and a line-rhythm simulation before you order.",
  },
  {
    title: "Fabrication & guarding",
    text: "Frames, legs and guarding are made in our own shop; MIG and TIG welding with documented visual inspection.",
  },
  {
    title: "Electrical & control",
    text: "Panels, sensors and PLC programs are built in our electrical unit; wiring documentation is handed to the client.",
  },
  {
    title: "Installation & commissioning",
    text: "Our crew installs at your plant and runs trials with your real product until contract capacity is reached.",
  },
  {
    title: "Operator training",
    text: "Training during commissioning, a printed manual and a table of common faults with short fixes.",
  },
  {
    title: "Scheduled service",
    text: "A quarterly-visit contract with our mobile crews; part codes are stamped on the body, so spare orders go through without delay.",
  },
];

/* ---------- Isometric SVG: stations (coordinates in % of the frame) ---------- */

export type IsoStation = {
  id: string;
  x: number; // horizontal percent
  y: number; // vertical percent
  title: string;
  text: string;
  tip: "center" | "start" | "end"; // tooltip alignment at the frame edges
};

export const isoStations: IsoStation[] = [
  {
    id: "hopper",
    x: 19,
    y: 27,
    title: "1 — Feed hopper",
    text: "A 304 stainless tank with an electric vibrator; product drops from above into the chain pockets.",
    tip: "end",
  },
  {
    id: "conveyor",
    x: 33.5,
    y: 61,
    title: "2 — Chain pockets",
    text: "Pinned chain with formed pockets; the pocket pitch is interlocked with film speed.",
    tip: "center",
  },
  {
    id: "seal",
    x: 37,
    y: 46,
    title: "3 — Heat sealing station",
    text: "Two pairs of heated rollers and the fin-seal element; temperature is set from the HMI.",
    tip: "center",
  },
  {
    id: "cut",
    x: 63,
    y: 78,
    title: "4 — Centrifugal cutting",
    text: "The cutting blade runs behind a safety guard; pack length is checked against the printed code before cutting.",
    tip: "center",
  },
  {
    id: "panel",
    x: 83,
    y: 73.5,
    title: "5 — Control panel",
    text: "PLC and inverter drives in an IP54 cabinet; documented wiring is handed over to the client.",
    tip: "start",
  },
];

export const isoFigureCaption =
  "Isometric schematic of a sample packaging line; hover over the points — or reach them with the Tab key — to read about each station.";

/* ---------- Capacity table (sortable) ---------- */

export type LineRow = {
  name: string;
  client: string;
  cap: number;
  unit: string;
  year: number;
};

export const lines: LineRow[] = [
  { name: "Rotary biscuit wrapping line", client: "Shirini Dorast, Ardabil", cap: 220, unit: "packs/min", year: 2020 },
  { name: "Cake sheeting and coding line", client: "Kiksara Arya, Karaj", cap: 140, unit: "packs/min", year: 2022 },
  { name: "Solid-dose pharma transfer line", client: "Sabar Pharmaceuticals, Tehran", cap: 12, unit: "m/min", year: 2021 },
  { name: "Ampoule warehouse modular conveyor", client: "Sabar Pharmaceuticals, Tehran", cap: 9, unit: "m/min", year: 2023 },
  { name: "Yogurt line palletizer", client: "Sahand Dairy, Tabriz", cap: 25, unit: "pallets/hour", year: 2023 },
  { name: "Beverage bottle transfer line", client: "Avagan Beverages, Mianeh", cap: 10, unit: "m/min", year: 2024 },
  { name: "Pallet chain transfer platform", client: "Kian Food Group, Karaj", cap: 900, unit: "kg per pallet", year: 2019 },
  { name: "Dual-auger wafer wrapping line", client: "Shirini Dorast, Ardabil", cap: 140, unit: "packs/min", year: 2024 },
];

/* ---------- Delivered projects ---------- */

export type ExecProject = {
  name: string;
  client: string;
  industry: string;
  area: string;
  duration: string;
  year: string;
  scope: string;
  img: string;
  imgAlt: string;
  note: string;
};

export const execProjects: ExecProject[] = [
  {
    name: "Biscuit wrapping line",
    client: "Shirini Dorast, Ardabil",
    industry: "Confectionery",
    area: "850 m² hall",
    duration: "7 weeks of installation and commissioning",
    year: "2020",
    scope: "Two MBR-140 machines, 34 m of modular conveyor, and the line's central power panel.",
    img: "/img/sabalan/factory-hall.webp",
    imgAlt: "Production hall of the Shirini Dorast confectionery with the installed wrapping line",
    note: "Steady line capacity reached 195 packs per minute after one month of trial running.",
  },
  {
    name: "Solid-dose pharma transfer",
    client: "Sabar Pharmaceuticals, Tehran",
    industry: "Pharmaceutical",
    area: "420 m² hall",
    duration: "5 weeks of installation and commissioning",
    year: "2021",
    scope: "Six NM-40 modules with stainless guarding, interlocked with the existing packaging PLC.",
    img: "/img/sabalan/nm40.webp",
    imgAlt: "Modular conveyor installed in a pharmaceutical production hall",
    note: "The installation ran overnight so the daily production line never stopped.",
  },
  {
    name: "Yogurt line palletizer",
    client: "Sahand Dairy, Tabriz",
    industry: "Dairy",
    area: "1,100 m² hall",
    duration: "10 weeks of installation and commissioning",
    year: "2023",
    scope: "An ST-25 palletizer, an 18 m chain transfer platform and a forklift guidance system.",
    img: "/img/sabalan/pallets.webp",
    imgAlt: "Cartons of packed yogurt on the palletizer line",
    note: "The plant holds a quarterly service contract; inspections close every three months with a signed sheet.",
  },
  {
    name: "Beverage bottle line",
    client: "Avagan Beverages, Mianeh",
    industry: "Beverage",
    area: "640 m² hall",
    duration: "8 weeks of installation and commissioning",
    year: "2024",
    scope: "52 m of NB-65 belt conveyor, a visual inspection station and a six-lane indexer.",
    img: "/img/sabalan/workshop-weld.webp",
    imgAlt: "Building a conveyor frame at the Sabalan Industry welding shop",
    note: "The structures of this line were pre-assembled in modules and shipped in two batches.",
  },
];

/* ---------- About the factory ---------- */

export const aboutIntro = [
  "Our factory works from a 2,400 m² hall in Phase 2 of Sabalan Industrial Park, with three separate sections: a welding and fabrication hall, an assembly hall, and an electrical and control unit. That closeness is why an order moves from drawing to testing without shuttling between outside contractors.",
  "For procurement managers, one fact matters more than a slogan: every machine ships with stamped part codes and a test sheet, and after installation our mobile service crews put your line on their own calendar. Factory floor tours run on Thursdays at 10:00, by prior arrangement.",
];

export const timeline = [
  { year: "1999", title: "The start", text: "An 180 m² hall at Sabalan Industrial Park; the first order, a three-metre conveyor for a cake workshop." },
  { year: "2003", title: "First packaging machine", text: "A 600 m² welding hall comes on stream, and the first machine of the MBR series ships to a wafer plant." },
  { year: "2010", title: "Electrical & control unit", text: "Panels and PLC programs come from this unit from then on; we keep no outside control contractor." },
  { year: "2017", title: "Factory expansion", text: "The hall reaches 2,400 m²; installation and service crews split into six independent teams." },
  { year: "2021", title: "The 100-line mark", text: "The 140th installed line goes on record, and quarterly scheduled-service contracts begin." },
  { year: "2024", title: "Modular series", text: "Conveyors are redesigned into the modular NM series, and a spare-parts store opens with 400 stock codes." },
];

export const team = [
  { name: "Ali Rahimi", role: "CEO, founder", note: "A mechanical engineer; he has stayed with the factory since that three-metre conveyor of 1999." },
  { name: "Hossein Malekzadeh", role: "Technical & production manager", note: "Plans the fabrication and assembly halls; runs the line's morning meeting." },
  { name: "Solmaz Azizi", role: "Head of mechanical design", note: "Frame and guarding design; keeper of the drawing library." },
  { name: "Reza Najafzadeh", role: "Conveyor designer", note: "Line layouts and NM modules; every drawing ships with two test copies." },
  { name: "Mehdi Noripour", role: "Welding shop foreman", note: "MIG and TIG weld inspection; logs the sheet for every frame." },
  { name: "Samira Ghadiri", role: "Electrical & control unit", note: "PLC programs and the HMI recipe manager for the MBR series." },
  { name: "Babak Farhadi", role: "Production planning", note: "Schedules orders and keeps the assembly hall in step with on-site installation." },
  { name: "Akbar Pirmoradi", role: "Quality control", note: "Trials with the client's real product before shipment; files the test sheet." },
  { name: "Elnaz Sharifi", role: "Contracts & procurement", note: "Installation and service contracts; chases steel and inbound parts." },
  { name: "Yaghoub Hosseinzadeh", role: "Installation supervisor", note: "Mobile crews; from unloading at the dock to provisional line handover." },
  { name: "Mojtaba Ebrahimi", role: "Service & spare parts", note: "Runs the 400-code parts store; answers spare-part inquiries the same day." },
  { name: "Faezeh Mirzaei", role: "Modelling & documentation", note: "Part drawings and the isometric schematics in the handover manuals." },
  { name: "Vahid Abdollahi", role: "Warehouse & logistics", note: "Shipping crates for modules and intercity waybills." },
  { name: "Maryam Dolatkhah", role: "Technical office", note: "Coordinates factory tours and keeps the warranty records." },
];

export const certifications = [
  { title: "ISO 9001:2015", text: "Quality management system for the production and assembly hall" },
  { title: "ISO 45001:2018", text: "Occupational health and safety in the welding shop" },
  { title: "CE", text: "The export version of the MBR-220 machine" },
];

export const certNote =
  "The certificates above are demo samples. In an in-person meeting, the original certificates and test sheets are shown.";

/* ---------- Contact ---------- */

export const contact = {
  address: "Phase 2, Kargar Street, No. 24, Sabalan Industrial Park, Ardabil, Iran",
  phone: "045-33624400",
  email: "info@sabalan-industry.ir",
  hours: "Saturday to Thursday, 8:00–17:00",
  tour: "Factory floor tours: Thursdays at 10:00, by prior arrangement.",
  products: ["Consultation for a new line", ...machines.map((m) => `${m.name} — code ${m.code}`)],
  capacities: ["Not decided yet", "Low — up to 60 packs per minute", "Medium — 60 to 150 packs per minute", "High — above 150 packs per minute"],
};

/* Latin-digit Toman formatter for the English tree (kept for parity with the pattern). */
export const tomanEn = (n: number) => n.toLocaleString("en-US") + " Toman";

export const meta = {
  home: {
    title: "Sabalan Industry — packaging and conveyor machinery, 26 years",
    description:
      "Manufacturer of rotary wrapping machines and modular belt conveyors at Sabalan Industrial Park; since 1999, with warranty and scheduled service.",
  },
  products: {
    title: "Machinery — Sabalan Industry",
    description: "The list of packaging and conveyor machines, filterable by category, industry and capacity.",
  },
  mbr: {
    title: "MBR-220 — four-side-seal rotary wrapper — Sabalan Industry",
    description: "The spec sheet for the MBR-220 rotary packaging machine: dimensions, power, capacity, consumable parts and warranty.",
  },
  nm: {
    title: "NM-40 — modular belt conveyor — Sabalan Industry",
    description: "The spec sheet for the NM-40 modular belt conveyor: dimensions, speed, allowable load, consumable parts and warranty.",
  },
  tavan: {
    title: "Capabilities — Sabalan Industry",
    description: "Engineering services from line design to scheduled service, the packaging-line schematic and the capacity table of installed lines.",
  },
  projects: {
    title: "Projects — Sabalan Industry",
    description: "Four installed lines in confectionery, pharma, dairy and beverage; with hall size and lead time.",
  },
  about: {
    title: "The factory — Sabalan Industry",
    description: "A 2,400 m² factory at Sabalan Industrial Park, a 14-person team, a 26-year timeline and factory floor tours.",
  },
  contact: {
    title: "Technical inquiry — Sabalan Industry",
    description: "A technical inquiry form for packaging and conveyor machinery with a tracking code; phone, address and factory tours.",
  },
} as const;
