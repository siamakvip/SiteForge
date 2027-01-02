/* English tree of the Reshteh Conference demo (0.20.0) — translated mirror of content.ts.
 * All user-visible copy lives here; the EN JSX reads from this file.
 * Numbers are identical to the Persian tree, in Latin digits. */

export const brand = {
  name: "Reshteh Conference",
  short: "Reshteh",
  edition: "Fourth Edition",
  focus: "This year's focus: Iranian consumer hardware",
  tagline: "An in-person event for developers and technical product builders",
  dates: "Thursday 4 – Saturday 6 March 2027",
  datesISO: "2027-03-04T09:00:00+03:30",
  place: "Arka Conference Complex, Tehran",
  stats: ["32 sessions in 3 halls", "8 workshops", "1,200 seats"],
};

export const nav = [
  { href: "/en/reshteh-conf/", label: "Home" },
  { href: "/en/reshteh-conf/schedule/", label: "Schedule" },
  { href: "/en/reshteh-conf/speakers/", label: "Speakers" },
  { href: "/en/reshteh-conf/mahal/", label: "Venue" },
  { href: "/en/reshteh-conf/contact/", label: "Contact" },
];

export const hero = {
  kicker: "A tech conference — Tehran, fourth edition",
  titleA: "Consumer hardware,",
  titleB: "on stage.",
  lead:
    "Three days, three halls, one conversation running from the factory floor to the main stage. This year Reshteh is about the device you can design, build and sell in Iran.",
  cta: { href: "/en/reshteh-conf/ticket/", label: "Buy a ticket" },
  secondary: { href: "/en/reshteh-conf/schedule/", label: "The three-day schedule" },
  image: { src: "/img/reshteh/hero-stage.webp", alt: "The main conference stage in red stage light, with a large screen" },
  caption: "Reshteh Hall — the main stage, third edition",
  countLabels: ["Days", "Hours", "Minutes", "Seconds"],
  archive: { label: "Fourth edition archive", note: "This edition has taken place; the full program and session notes are available on the schedule page." },
};

/* ---------- Tracks ---------- */

export const tracks = ["Hardware", "Product Design", "Production & Supply", "Software & Data"] as const;
export type Track = (typeof tracks)[number];

export const levels = ["General", "Beginner", "Intermediate", "Advanced"] as const;
export type Level = (typeof levels)[number];

/* ---------- Halls ---------- */

export const halls = [
  { id: "rashteh", name: "Reshteh Hall", cap: "720 seats", note: "The main stage with a large screen and full stage system; keynotes and general sessions." },
  { id: "qotb", name: "Qotb Hall", cap: "210 seats", note: "A single-track room with a second screen; technical sessions and long Q&A." },
  { id: "baft", name: "Baft Hall", cap: "80 seats", note: "The workshop room; work benches, power at every seat, limited capacity with registration." },
] as const;

/* ---------- Three-day program ---------- */

export const days = [
  { key: "d1", label: "Day One", date: "Thursday 4 March", hours: "09:00–22:00" },
  { key: "d2", label: "Day Two", date: "Friday 5 March", hours: "10:00–22:00" },
  { key: "d3", label: "Day Three", date: "Saturday 6 March", hours: "09:30–19:00" },
] as const;

export type Session = {
  id: string;
  day: 0 | 1 | 2;
  time: string; // mono hours
  hall: string;
  title: string;
  speaker: string;
  track: Track;
  level: Level;
  abs: string;
  href?: string;
};

const S = (
  id: string,
  day: 0 | 1 | 2,
  time: string,
  hall: string,
  title: string,
  speaker: string,
  track: Track,
  level: Level,
  abs: string,
  href?: string,
): Session => ({ id, day, time, hall, title, speaker, track, level, abs, href });

export const sessions: Session[] = [
  // ---------- Day One ----------
  S("d1-open", 0, "09:00", "Reshteh", "Opening: the story of the fourth edition", "Shirin Abedi", "Hardware", "General",
    "The conference chair sets up this year's focus, the logic behind the three-day layout, and what makes this edition's approach different: why the program has turned from \"platform\" to \"device\"."),
  S("d1-keynote", 0, "09:45", "Reshteh", "Keynote: why consumer hardware, why now", "Farhad Amani", "Hardware", "General",
    "A technical and economic look at the opening of the past five years: what has changed so that building a consumer device in Iran — from idea to shelf — now makes practical sense."),
  S("jalase-ai-sakhtafzar", 0, "11:00", "Reshteh", "On-device AI: from model to silicon", "Sepehr Azari", "Hardware", "Intermediate",
    "From model size and quantization to memory ceilings and consumer accelerators; three case studies of devices that run the model on the device itself.",
    "/en/reshteh-conf/sessions/jalase-ai-sakhtafzar/"),
  S("d1-body", 0, "11:00", "Qotb", "An enclosure that guides the hand", "Amir Ghazipour", "Product Design", "Beginner",
    "Industrial design principles for home devices; from material choice to tooling volumes and tool cost, with real examples from two products."),
  S("d1-matter", 0, "12:00", "Qotb", "Matter and real connectivity in an Iranian home", "Elham Barzegar", "Software & Data", "Intermediate",
    "The Matter protocol in practice: which parts hold up for the domestic market, where it needs reworking, and the companion app's role in the pairing experience."),
  S("d1-panel-supply", 0, "14:00", "Reshteh", "Panel: sourcing components under real conditions", "Babak NikTab and Kaveh Raeisi", "Production & Supply", "General",
    "Three factories, three different experiences of component substitution, board redesign and supplier negotiation; with real cost and lead-time numbers."),
  S("d1-power", 0, "15:00", "Reshteh", "Battery and power: where a product lives or dies", "Soroush Ghasemi", "Hardware", "Intermediate",
    "Cell choice, charging circuitry, safety and testing; a checklist so your device still powers on without drama in its second year."),
  S("d1-docs", 0, "15:00", "Qotb", "Building trust with open documentation", "Linda Mousavi", "Product Design", "Beginner",
    "Why publishing schematics and repair documentation works for a brand nobody knows yet; success stories and common mistakes."),
  S("d1-ws-kicad", 0, "16:00", "Baft", "Workshop: your first two-layer board in KiCad", "Arman Sabouri", "Hardware", "Beginner",
    "A two-hour workshop from schematic to fabrication output; for anyone who has never made a board. Bring your own laptop."),
  S("d1-tiny-ml", 0, "17:00", "Reshteh", "A small model on a toaster: the real story", "Mahsa Tehrani", "Software & Data", "Intermediate",
    "Running a detection model on a memory-starved microcontroller; from quantization to the accuracy drop and the choice of a practical threshold."),
  S("d1-demo-night", 0, "20:00", "Reshteh", "Demo night: the devices of the fourth edition", "The exhibition team", "Hardware", "General",
    "Ten devices from the teams on site, three minutes each on stage; direct questions to the builders and a close look in the lobby afterwards."),

  // ---------- Day Two ----------
  S("d2-keynote", 1, "10:00", "Reshteh", "Keynote: mass production, the real bottleneck", "Kaveh Raeisi", "Production & Supply", "General",
    "From a working sample to a thousand devices: the distance teams underestimate. The assembly line, test jigs and the logic of yield rates."),
  S("jalase-bord-sabz", 1, "11:00", "Reshteh", "The Green Board: production-ready PCB design", "Arman Sabouri", "Hardware", "Intermediate",
    "Design rules for domestic production; from layer and solder-mask choices to coordinating with the assembly shop and cutting the cost per board.",
    "/en/reshteh-conf/sessions/jalase-bord-sabz/"),
  S("d2-pricing", 1, "11:00", "Qotb", "Pricing without hiding the costs", "Linda Mousavi", "Product Design", "Intermediate",
    "A pricing model for a consumer device; working out the BOM, after-sales service and channel margin, transparently and defensibly."),
  S("d2-sensors", 1, "12:00", "Qotb", "Choose your sensors the simple way", "Farhad Amani", "Hardware", "Beginner",
    "A guide to picking temperature, weight and humidity sensors for consumer use; where more precision just means cost and pointless error."),
  S("d2-mcu", 1, "14:00", "Reshteh", "MCU or module? An architecture decision", "Soroush Ghasemi", "Hardware", "Intermediate",
    "Designing around a serious microcontroller versus a ready-made module; with cost worked out for volumes from 500 to 50,000 devices."),
  S("d2-bootloader", 1, "14:00", "Qotb", "Secure bootloaders and firmware updates", "Aida Moghadam", "Software & Data", "Advanced",
    "Firmware signing, safe rollback and surviving a power cut mid-update; an architecture that rescues the device from unrecoverable failure."),
  S("d2-ws-prototype", 1, "15:00", "Baft", "Workshop: prototyping with off-the-shelf modules", "Mahsa Tehrani", "Software & Data", "Beginner",
    "From idea to a demoable sample in one afternoon; connect a network module, a sensor and a simple control panel, with no soldering."),
  S("d2-panel-fund", 1, "15:30", "Reshteh", "Panel: capital for Iranian hardware", "Babak NikTab and Shirin Abedi", "Production & Supply", "General",
    "Why investors treat hardware cautiously and which structures raise a team's odds; drawn from three rounds of fundraising."),
  S("d2-box", 1, "16:30", "Qotb", "The box, the leaflet and the first experience", "Dorsa Sharifi", "Product Design", "Beginner",
    "The first minutes of the user's relationship with the device; packaging that guides, and labels people actually read."),
  S("d2-qc", 1, "17:30", "Reshteh", "QC: from the first sample to the shipment", "Kaveh Raeisi", "Production & Supply", "Intermediate",
    "The structure of production-line tests, AQL sampling and the hard accept-or-reject calls on a shipment; with a real inspection report."),
  S("d2-qa-night", 1, "20:00", "Reshteh", "Open Q&A with the builders", "Shirin Abedi", "Hardware", "General",
    "A session with no slides; your questions, and long honest answers from the builders attending the conference."),

  // ---------- Day Three ----------
  S("d3-keynote", 2, "09:30", "Reshteh", "Keynote: from prototype to the store shelf", "Farhad Amani", "Hardware", "General",
    "The sales channel for a consumer device in Iran; negotiating with retail chains, stepped pricing and building after-sales service."),
  S("d3-dfm", 2, "10:30", "Qotb", "Design for assembly: rules that cut cost", "Babak NikTab", "Production & Supply", "Intermediate",
    "Ten simple design-for-assembly rules that bring down the cost per device; with before-and-after redesign photos."),
  S("d3-sense", 2, "11:30", "Reshteh", "Sound and light: the details that read as quality", "Dorsa Sharifi", "Product Design", "Intermediate",
    "Beeper tone, LED color and the behavior of status lights; why two devices with identical hardware feel different in the hand."),
  S("d3-ws-data", 2, "11:30", "Baft", "Workshop: device data for product improvement", "Mahsa Tehrani", "Software & Data", "Intermediate",
    "What data to collect, with what consent and at what volume; building a simple device-health dashboard from zero."),
  S("d3-app", 2, "13:00", "Reshteh", "The companion app: when the user never opens it", "Elham Barzegar", "Software & Data", "Intermediate",
    "Designing a device that works fully without the app; the app exists for setup and maintenance, not as a lock on features."),
  S("d3-mold", 2, "14:00", "Reshteh", "Tooling and injection molding: building the enclosure in Iran", "Kaveh Raeisi", "Production & Supply", "Intermediate",
    "Ordering a mold, the real lead time and cost at volume; choosing materials and the mistakes that wreck the tool in month two."),
  S("d3-story", 2, "15:00", "Qotb", "Telling the story of a product nobody knows", "Linda Mousavi", "Product Design", "Beginner",
    "Messaging for a new category; how to explain in three sentences what the device does and why it can be trusted."),
  S("d3-resilience", 2, "16:00", "Reshteh", "Supply chain resilience", "Babak NikTab", "Production & Supply", "Advanced",
    "Designing for component substitution from day one; pin-by-pin documentation, safety stock and a three-month shortage scenario."),
  S("d3-endurance", 2, "16:30", "Qotb", "Endurance testing: break it before the user does", "Soroush Ghasemi", "Hardware", "Intermediate",
    "Life-test protocols, charge cycles and temperature drift; the minimum testing to run before launch."),
  S("d3-closing", 2, "17:30", "Reshteh", "Closing session and the fifth-edition theme", "Shirin Abedi", "Hardware", "General",
    "Three days summed up, the fourth edition's numbers announced, and the fifth edition's theme revealed."),
];

export const sessionsByDay = (d: 0 | 1 | 2) => sessions.filter((s) => s.day === d);

/* ---------- Speakers ---------- */

export type Speaker = {
  name: string;
  track: Track;
  role: string;
  bio: string;
  photo?: { src: string; alt: string };
};

export const speakers: Speaker[] = [
  {
    name: "Sepehr Azari",
    track: "Hardware",
    role: "Founder & CTO, Mehrchip",
    bio: "Seven years of system design on consumer accelerators; his group took the first domestically-built detection camera module to production.",
    photo: { src: "/img/reshteh/speaker-1.webp", alt: "Sepehr Azari, founder of Mehrchip" },
  },
  {
    name: "Arman Sabouri",
    track: "Hardware",
    role: "Senior PCB designer, BardAb",
    bio: "Designer of more than sixty industrial and consumer boards; for two years he has been reworking BardAb's assembly shop for domestic production.",
    photo: { src: "/img/reshteh/speaker-2.webp", alt: "Arman Sabouri, PCB designer" },
  },
  {
    name: "Farhad Amani",
    track: "Hardware",
    role: "VP of Engineering, RayanSys",
    bio: "Owned the architecture of three generations of smart lighting devices; he speaks about the distance between an engineering sample and a sellable product.",
  },
  {
    name: "Soroush Ghasemi",
    track: "Hardware",
    role: "Independent power and battery designer",
    bio: "Consults on power-supply and battery design for small teams; he also ran the battery-safety workshop at the second and third editions of Reshteh.",
  },
  {
    name: "Amir Ghazipour",
    track: "Product Design",
    role: "Industrial designer, Ghat'eh Studio",
    bio: "Designed enclosures for several home cooking and health devices; his focus is tooling cost at low volumes.",
  },
  {
    name: "Dorsa Sharifi",
    track: "Product Design",
    role: "Head of Product Experience, PixelKala",
    bio: "From sound design and status lights to packaging; her team measures the user's first experience within the first three minutes.",
  },
  {
    name: "Linda Mousavi",
    track: "Product Design",
    role: "Independent product brand strategist",
    bio: "Has worked with newly-founded hardware teams on messaging, transparent pricing and open documentation.",
  },
  {
    name: "Babak NikTab",
    track: "Production & Supply",
    role: "Component supply chain consultant",
    bio: "Twelve years of technical purchasing at two assembly plants; now he teaches small teams a method for component substitution.",
  },
  {
    name: "Kaveh Raeisi",
    track: "Production & Supply",
    role: "Plant manager, Avand SMT assembly",
    bio: "From line setup to shipment quality control; he looks at the product from the factory's side, not the other way around.",
  },
  {
    name: "Mahsa Tehrani",
    track: "Software & Data",
    role: "Researcher in small on-edge models",
    bio: "Works on running compact models on memory-constrained microcontrollers; interested in real deployments, not ideal demos.",
  },
  {
    name: "Elham Barzegar",
    track: "Software & Data",
    role: "Engineer for companion apps and device OTA",
    bio: "Designed the update system and companion app for three product lines; advocates devices that work fully without the app.",
  },
  {
    name: "Aida Moghadam",
    track: "Software & Data",
    role: "Firmware and secure-bootloader engineer",
    bio: "Works on firmware signing and failure recovery on memory-constrained devices; previously built the energy component of an urban relocation project.",
  },
];

export const speakersOfTrack = (t: Track | "All") => (t === "All" ? speakers : speakers.filter((s) => s.track === t));

export function sessionTitlesOf(name: string): string[] {
  return sessions.filter((s) => s.speaker.includes(name)).map((s) => s.title);
}

/* ---------- Full sessions (dedicated pages) ---------- */

export type FullSessionId = "jalase-ai-sakhtafzar" | "jalase-bord-sabz";

export type FullSession = {
  id: FullSessionId;
  title: string;
  lead: string;
  story: string[];
  takeaways: string[];
  speaker: string;
  speakerRole: string;
  speakerBio: string;
  photo: { src: string; alt: string; width: number; height: number };
};

export const fullSessions: Record<FullSessionId, FullSession> = {
  "jalase-ai-sakhtafzar": {
    id: "jalase-ai-sakhtafzar",
    title: "On-device AI: from model to silicon",
    lead:
      "Running the model on the device itself instead of shipping data out; this session walks the technical path of that decision, from model choice to a consumer accelerator.",
    story: [
      "Many teams train the model in the cloud and demo it on a laptop; in month nine of the project they discover that a device with tens of megabytes of memory and a two-watt thermal budget is a different house entirely. Sepehr Azari has walked this road on three real products, and in this session he shows the differences with numbers.",
      "The first part of the session covers model size and quantization: which layers can go eight-bit, how much accuracy drops, and in which applications that drop is acceptable. The second part reaches the hardware: choosing an MCU with a vector-processing cluster or a ready-made module, and the real cost of each path at consumer volumes.",
      "The session closes with three case studies: an empty-tank detector, a household electricity-pattern classifier and fan-failure detection. For each one, the model version, memory ceiling, final accuracy and the team's final call are given — including the case where the team decided to drop the model entirely.",
    ],
    takeaways: [
      "A practical method for sizing a model against a memory ceiling and a thermal budget",
      "The quantization pipeline, and measuring accuracy loss with the right benchmark",
      "Criteria for choosing between an MCU with a vector accelerator and a ready-made module at consumer volumes",
      "Three case studies with published numbers, including one decision to drop the model",
    ],
    speaker: "Sepehr Azari",
    speakerRole: "Founder & CTO, Mehrchip",
    speakerBio:
      "Seven years of system design on consumer accelerators; his group took the first domestically-built detection camera module to production and published its technical documentation openly.",
    photo: { src: "/img/reshteh/speaker-1.webp", alt: "Sepehr Azari, founder of Mehrchip", width: 900, height: 675 },
  },
  "jalase-bord-sabz": {
    id: "jalase-bord-sabz",
    title: "The Green Board: production-ready PCB design",
    lead:
      "A board that works beautifully on your desk can be a nightmare in the assembly shop. This session opens up the rules of design for domestic production, with before-and-after examples.",
    story: [
      "Most demo boards are designed assuming a shop with precise equipment and experienced operators; when the same files reach a real domestic shop, assembly costs climb and yield drops. Arman Sabouri, designer of sixty industrial boards, has seen this gap from both sides of the table.",
      "The session starts with simple rules: choosing layer count based on the shop's real process, spacing parts for visual inspection and rework, picking solder mask and surface finish against the shop's inventory, and assembly documentation that lowers operator cost. Each rule is shown with a real before-and-after case.",
      "The final part is about the designer–shop relationship: how to request a quotation, which questions to ask before ordering and what to demand in the review meeting. The goal is that your next board is designed \"production-ready\" from day one, not retrofitted later at redesign cost.",
    ],
    takeaways: [
      "Ten design rules for domestic production, each with a before-and-after example",
      "How to choose layers, solder mask and surface finish against the shop's real capability",
      "An assembly-documentation checklist that lowers operator cost",
      "The structure of quotations and joint design reviews with the assembly shop",
    ],
    speaker: "Arman Sabouri",
    speakerRole: "Senior PCB designer, BardAb",
    speakerBio:
      "Designer of more than sixty industrial and consumer boards; for two years he has reworked BardAb's assembly shop for domestic production and publishes its yield data.",
    photo: { src: "/img/reshteh/speaker-2.webp", alt: "Arman Sabouri, PCB designer", width: 900, height: 675 },
  },
};

/* ---------- Tickets ---------- */

export type Tier = {
  id: "student" | "regular" | "org";
  name: string;
  price: number; // Toman
  unit: string;
  note: string;
  perks: string[];
  minQty: number;
  maxQty: number;
};

export const tiers: Tier[] = [
  {
    id: "student",
    name: "Student",
    price: 980000,
    unit: "person",
    note: "For students; a valid card is checked at the entrance.",
    perks: ["Access to sessions in all three halls", "Refreshments and lunch on all three days", "The digital session notes", "No workshop access"],
    minQty: 1,
    maxQty: 2,
  },
  {
    id: "regular",
    name: "Standard",
    price: 2450000,
    unit: "person",
    note: "The full three-day pass for all attendees.",
    perks: ["Access to sessions in all three halls", "Priority workshop registration", "Refreshments and lunch on all three days", "Session recordings for one month"],
    minQty: 1,
    maxQty: 6,
  },
  {
    id: "org",
    name: "Team",
    price: 4900000,
    unit: "person",
    note: "For teams; minimum purchase of three tickets.",
    perks: ["Everything in the Standard pass", "A dedicated lounge and a team alignment session", "Reserved seats at keynotes", "A formal corporate invoice"],
    minQty: 3,
    maxQty: 6,
  },
];

/* Latin-digit Toman formatter for the English tree. */
export const tomanEn = (n: number) => n.toLocaleString("en-US") + " Toman";

export const scholarship = {
  title: "Student scholarship",
  text:
    "80 free tickets, backed by the program's supporters, for undergraduate and graduate students in electrical engineering, computer science, mechanical engineering and industrial design. Write a short application about a project you have built or want to build; the program committee does the review and the results are announced publicly.",
  deadline: "Application deadline: 15 February 2027",
  announce: "Results announced: 21 February 2027",
  cta: { href: "/en/reshteh-conf/contact/", label: "Apply through the secretariat" },
};

/* ---------- Quick questions ---------- */

export const faq = [
  {
    q: "Will sessions be recorded?",
    a: "Sessions in Reshteh Hall are recorded and available to Standard and Team ticket holders for one month after the conference. Sessions in Qotb Hall and the Baft workshops are not recorded.",
  },
  {
    q: "Do workshops require separate registration?",
    a: "Yes; Baft Hall seats 80 people. Standard and Team holders register with priority, and the workshop list opens two weeks before the conference.",
  },
  {
    q: "Can I change the ticket holder's name?",
    a: "Up to seven days before the conference, the secretariat changes the name on a ticket at no charge; after that it is only possible during a fixed window on the first day.",
  },
  {
    q: "What proof do I need for a student ticket?",
    a: "A valid student card is checked at the entrance. If your card is not valid during the conference dates, the price difference with the Standard ticket is collected at the door.",
  },
  {
    q: "What is access like for people with mobility needs?",
    a: "The complex entrance is step-free and the elevator reaches the session floor. Eight wheelchair spaces are reserved in Reshteh Hall; contact the secretariat to arrange them.",
  },
];

/* ---------- Venue ---------- */

export const venue = {
  name: "Arka Conference Complex",
  address: "Arka Conference Complex, Africa Blvd. (Nelson Mandela), past Sa'at Park, Tehran",
  image: { src: "/img/reshteh/venue-hall.webp", alt: "A conference hall with rows of seats and soft stage lighting", width: 900, height: 514 },
  access: [
    { k: "Metro", v: "Vanak station (Line 1), then ten minutes by taxi or on foot to Africa Boulevard" },
    { k: "Bus", v: "Africa Boulevard line, Sa'at Park stop; a two-minute walk" },
    { k: "Parking", v: "On-site parking with limited capacity; the secretariat recommends the metro" },
    { k: "Admission", v: "Gates open one hour before each day's first session; check in with your ticket code" },
  ],
  stay: [
    { name: "Negar Vanak Hotel", note: "Conference rate; mention \"Reshteh\" when booking to get the attendee discount.", dist: "Five minutes on foot" },
    { name: "Vanak neighborhood suites", note: "The secretariat's short list for short stays; arranged directly with the host.", dist: "Ten minutes on foot" },
  ],
  accessNote:
    "The entrance is step-free, the elevator reaches the session floor, and eight wheelchair spaces are reserved in Reshteh Hall. Contact the secretariat before the conference to arrange assistance.",
};

/* ---------- Sponsors ---------- */

export const sponsors = {
  list: ["Mehrchip", "RayanSys", "BardAb", "PixelKala", "Avand Electronics", "Ghat'eh Studio", "Edge Network", "NasimData"],
  packages: [
    { name: "Principal sponsor", price: "From 120,000,000 Toman", note: "Logo on stage, a five-minute pitch, a lobby booth" },
    { name: "Workshop sponsor", price: "From 65,000,000 Toman", note: "Naming rights for one workshop, an equipment booth in Baft Hall" },
    { name: "Scholarship sponsor", price: "From 45,000,000 Toman", note: "Covers part of the student scholarship tickets in the sponsor's name" },
  ],
};

/* ---------- Contact ---------- */

export const contact = {
  address: "Reshteh Conference secretariat, 2nd floor, Arka Conference Complex, Africa Blvd., Tehran",
  email: "desk@reshteh-conf.ir",
  phone: "021-88774520",
  hours: "Saturday to Tuesday, 10:00–17:00",
  sponsorForm: {
    kinds: ["Principal sponsorship", "Workshop sponsorship", "Student scholarship sponsorship", "Exhibition booth"],
  },
};

/* ---------- Metadata ---------- */

export const pageMetaMap = {
  home: {
    title: "Reshteh Conference — Fourth Edition, consumer hardware, Tehran",
    description:
      "An in-person tech conference in Tehran; 32 sessions in 3 halls and 8 workshops on Iranian consumer hardware. Thursday 4 – Saturday 6 March 2027, Arka Conference Complex.",
  },
  schedule: {
    title: "The three-day schedule — Reshteh Conference",
    description: "The full calendar of 32 sessions across three days and three halls; times, halls and speakers for every session.",
  },
  aiSession: {
    title: "On-device AI — a Reshteh Conference session",
    description: "Details of \"On-device AI: from model to silicon\" with Sepehr Azari; day one, Reshteh Hall.",
  },
  bordSession: {
    title: "The Green Board — a Reshteh Conference session",
    description: "Details of \"The Green Board: production-ready PCB design\" with Arman Sabouri; day two, Reshteh Hall.",
  },
  speakers: {
    title: "Speakers — Reshteh Conference",
    description: "Reshteh Conference speakers by track: hardware, product design, production and supply, software and data.",
  },
  mahal: {
    title: "Venue and halls — Reshteh Conference",
    description: "Arka Conference Complex, Tehran; the halls, access, accommodation and accessibility services.",
  },
  ticket: {
    title: "Tickets — Reshteh Conference",
    description: "Three ticket tiers with transparent pricing: Student, Standard and Team; plus the student scholarship.",
  },
  contact: {
    title: "Contact and sponsors — Reshteh Conference",
    description: "The Reshteh Conference secretariat and the sponsorship request form.",
  },
} as const;
