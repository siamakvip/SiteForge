/* content.en.ts — all copy and data for the Raah-e Dad Law Institute, English tree.
 * Translated mirror of content.ts: all user-visible copy lives here; EN JSX reads from this file.
 * All names, numbers and events are fictional samples. Numbers are identical to the Persian tree, in Latin digits. */

export const brand = {
  name: "Raah-e Dad Law Institute",
  short: "Raah-e Dad",
  law: "Outcomes are not guaranteed; the process is.",
  tagline: "A law institute for real estate and commercial contracts, Tehran",
  since: 2006,
  address: "No. 12, 3rd Floor, Khordmand-e Shomali St., Karim Khan Zand Ave., Tehran",
  phone: "+98 21 8890 4520",
  phoneTel: "02188904520",
  email: "info@raahedad.ir",
  hours: "Saturday to Wednesday, 9:00–18:00",
};

export const nav = [
  { href: "/en/raahedad/", label: "Home" },
  { href: "/en/raahedad/hozh-ha/", label: "Practice Areas" },
  { href: "/en/raahedad/vokala/", label: "Lawyers" },
  { href: "/en/raahedad/maqalat/", label: "Notes" },
];

export const contact = {
  address: brand.address,
  phone: brand.phone,
  phoneTel: brand.phoneTel,
  email: brand.email,
  hours: brand.hours,
};

export const hero = {
  kicker: "A law institute for real estate and commercial contracts, Tehran",
  title: ["Real estate and commercial contract counsel,", "from the first meeting to execution of the deed."],
  lead:
    "Raah-e Dad is an eight-lawyer institute in Karim Khan. Our house rule fits in one sentence: outcomes are not guaranteed; the process is. At the first meeting you receive a written estimate of the cost of your case package — so that before any decision, you know the route together with its cost and its timeline.",
  stats: [
    { num: "2006", label: "Year the practice opened" },
    { num: "8", label: "Lawyers at the institute" },
    { num: "6", label: "Practice areas" },
  ],
  image: { src: "/img/raahedad/hero-office.webp", alt: "The institute's meeting table with open case files and documents" },
  caption: "The institute's office, Karim Khan Zand",
  credit: "Raah-e Dad archive",
};

/* ---------- The two core practices ---------- */

export type MainHozeh = {
  idx: string;
  id: "amlak" | "tejarib";
  name: string;
  href: string;
  text: string;
  services: string[];
  image: { src: string; alt: string; caption: string };
};

export const mainHozeh: MainHozeh[] = [
  {
    idx: "01",
    id: "amlak",
    name: "Real Estate & Deed Registration",
    href: "/en/raahedad/hozh/amlak/",
    text:
      "Most matters in this practice begin with a deed-review meeting, not with a lawsuit. Our advice is to go through the deed and its registered entries together before any money changes hands; then decide whether to negotiate, to put a contract in writing, or to go to court.",
    services: [
      "Reviewing the deed and its registered entries before the transaction",
      "Drafting preliminary sale agreements and construction-partnership contracts",
      "Possession-restitution claims and disputes over common charges",
      "Business goodwill and leases of commercial premises",
    ],
    image: {
      src: "/img/raahedad/city-mlk.webp",
      alt: "A city view of Tehran's residential blocks on a bright day",
      caption: "Residential property in Tehran, within the practice's current caseload",
    },
  },
  {
    idx: "02",
    id: "tejarib",
    name: "Commercial Contracts",
    href: "/en/raahedad/hozh/tejarib/",
    text:
      "A contract whose clauses carry no numbers turns into a renegotiation on the day of dispute. We write sale, supply and agency agreements so that the route a dispute will take is clear in advance: who owes what, how much, by which deadline, and before which forum.",
    services: [
      "Drafting sale, supply and agency agreements",
      "Share transfers and shareholders' agreements",
      "Commercial debt recovery and bounced-cheque proceedings",
      "Mergers, restructuring and company liquidations",
    ],
    image: {
      src: "/img/raahedad/archive.webp",
      alt: "An archive shelf of contract folders and legal documents",
      caption: "The institute's contract archive, second floor",
    },
  },
];

/* ---------- Statutory quotations ---------- */

export type Ayat = { text: string; cite: string; note: string };

export const ayatHome: Ayat = {
  text: "Private contracts are binding on those who have concluded them, provided they are not in explicit contradiction of the law.",
  cite: "Article 10 of the Civil Code",
  note:
    "Every contract drafted at Raah-e Dad starts from this article: a clause is enforceable when it rests within the explicit letter of the law.",
};

export const ayatAmlak: Ayat[] = [
  {
    text: "A lease must specify its term; otherwise the lease is void.",
    cite: "Article 468 of the Civil Code",
    note:
      "The plainest clause that generates the most litigation; write the term with exact dates, not with phrases like “for as long as both parties are satisfied”.",
  },
  {
    text: "The lessor must deliver the leased property in a condition that permits the use intended by the parties.",
    cite: "Article 495 of the Civil Code",
    note:
      "The intended use must be put in writing; if you lease premises for a specific trade, name that trade in the contract.",
  },
];

export const ayatTejarib: Ayat[] = [
  {
    text:
      "Merchants, whether natural or legal persons, are of the following kinds: all persons who engage in commercial affairs by setting up a business dedicated to one or more commercial activities.",
    cite: "Article 2 of the Commercial Code",
    note:
      "Whether a party counts as a merchant is the border that brings the special rules of commercial law into play; draw that border clearly before signing the contract.",
  },
  {
    text:
      "Trading companies are of the following kinds: joint company, general partnership, limited partnership, joint-stock company, mixed joint-stock company, mixed non-joint-stock company, and limited liability company.",
    cite: "Article 20 of the Commercial Code",
    note:
      "The corporate form you choose sets the limits of your liability; make that choice with counsel, not by copying someone else's articles of association.",
  },
];

/* ---------- Case process (shared) ---------- */

export const rodd = [
  {
    num: "01",
    title: "First meeting and estimate",
    text:
      "Your account of events, an initial review of the documents, and delivery of a written estimate of the case-package cost. If continuing the route does not look reasonable, we say so on the spot and suggest an alternative.",
  },
  {
    num: "02",
    title: "Document and record review",
    text:
      "The deed, the correspondence and the property-registry or company records are read back through; the case map is drawn from those documents, not from first impressions.",
  },
  {
    num: "03",
    title: "A written strategy",
    text:
      "Before any step is taken, two or three possible routes are put in writing with the cost and time of each; the choice is yours, and your choice stays on the file.",
  },
  {
    num: "04",
    title: "Negotiation or litigation",
    text:
      "If the road to settlement is open, we manage the negotiation; if not, the briefs are written on the relevant statutory provisions and we appear at every hearing.",
  },
  {
    num: "05",
    title: "Follow-up and periodic reporting",
    text:
      "One short report each month: where the case stands, what is pending, and what costs lie ahead. Each stage ends with a deed delivered or a judgment issued.",
  },
];

/* ---------- Healthy-contract checklist ---------- */

export const checklist = {
  amlak: {
    title: "The healthy-contract checklist — a property transaction",
    items: [
      "Party details complete: national ID or legal-entity number, and address",
      "Deed particulars: registration number, title-plot number, area and permitted use",
      "The property's status as to release, mortgage and other registered encumbrances",
      "Price and payment schedule, each stage backed by a bank receipt",
      "Vacancy and handover dates; settlement of water, electricity and gas bills",
      "Liquidated-damages clause and the dispute forum: court or arbitration",
    ],
  },
  tejarib: {
    title: "The healthy-contract checklist — a commercial contract",
    items: [
      "Identification of the parties: companies with their latest official-gazette notice and a named lawful representative",
      "Subject matter and technical specification of the obligation in a numbered annex",
      "Duration, payment calendar and the formula for delay damages",
      "Liquidated damages stated as a number, not as “as the parties see fit”",
      "Termination and force-majeure terms with defined instances and notice periods",
      "The hearing forum: name of the arbitration institution, number of arbitrators, seat and language",
    ],
  },
};

/* ---------- The six practice areas (accordion) ---------- */

export type Hozeh = {
  id: "amlak" | "tejarib" | "khanevadeh" | "kar" | "melkit" | "davari";
  name: string;
  short: string;
  intro: string;
  services: string[];
  caseSample: string;
  href?: string;
};

export const hozeha: Hozeh[] = [
  {
    id: "amlak",
    name: "Real Estate & Deed Registration",
    short: "Real Estate",
    intro:
      "From deed review before a transaction to possession-restitution claims and common-charge disputes. In this practice, the cost of one pre-transaction meeting is usually a small fraction of the transaction's risk.",
    services: [
      "Reviewing the deed and its registered entries before the transaction",
      "Drafting preliminary sale agreements and construction-partnership contracts",
      "Possession-restitution claims and disputes over common charges",
      "Business goodwill and leases of commercial premises",
    ],
    caseSample:
      "A possession-restitution claim over a commercial unit in the old bazaar; from deed review to handover of the property in eleven months, with three court-appointed expert sessions and two settlement offers recorded in the minutes.",
    href: "/en/raahedad/hozh/amlak/",
  },
  {
    id: "tejarib",
    name: "Commercial Contracts",
    short: "Commercial",
    intro:
      "Drafting and reviewing sale, supply and agency agreements; shareholders' agreements and commercial debt recovery. Our focus is on the clauses that decide the day of dispute.",
    services: [
      "Drafting sale, supply and agency agreements",
      "Share transfers and shareholders' agreements",
      "Commercial debt recovery and bounced-cheque proceedings",
      "Mergers, restructuring and company liquidations",
    ],
    caseSample:
      "A shareholders' agreement for a data-processing company with three partners; four negotiation sessions, reworked exit and penalty clauses, and signature without any litigation.",
    href: "/en/raahedad/hozh/tejarib/",
  },
  {
    id: "khanevadeh",
    name: "Family",
    short: "Family",
    intro:
      "Divorce by mutual consent, enforcement of the dower, custody and visitation, confirmation of sole heirship and division of the estate. In family files, silence and deadlines matter as much as the pleadings.",
    services: [
      "Divorce by mutual consent and a written settlement agreement",
      "Custody and a structured visitation schedule",
      "Confirmation of sole heirship and division of the estate",
    ],
    caseSample:
      "Division of a property estate among four heirs; from the certificate of sole heirship to a signed division agreement in five months, without any contentious proceedings.",
  },
  {
    id: "kar",
    name: "Employment",
    short: "Employment",
    intro:
      "Drafting employment contracts, termination and damages claims, and recovery of wages and benefits. Most matters in this practice settle through negotiation before the labour-dispute board.",
    services: [
      "Drafting employment contracts and staff rulings",
      "Contract termination and damages claims",
      "Recovery of wages, overtime and end-of-service benefits",
    ],
    caseSample:
      "An end-of-service-benefits claim for a nine-person team at an industrial workshop; settled after two sessions at the labour office, with a signed settlement record.",
  },
  {
    id: "melkit",
    name: "Intellectual Property",
    short: "Intellectual Property",
    intro:
      "Registration of trademarks and patents, technology-transfer agreements, and responses to trademark opposition and infringement. In this practice, the filing date is a price that only becomes more expensive later.",
    services: [
      "Trademark and patent registration",
      "Technology-transfer and licensing agreements",
      "Responses to opposition and trademark infringement",
    ],
    caseSample:
      "Registration of a food-industry brand's trademark and a two-stage response to a third-party opposition; final registration after seven months.",
  },
  {
    id: "davari",
    name: "Arbitration",
    short: "Arbitration",
    intro:
      "Writing the arbitration clause before the dispute, and advocacy in the arbitration sessions after it. Arbitration shortens the road — but only if the clause was written properly.",
    services: [
      "Drafting arbitration clauses in contracts",
      "Advocacy in construction and commercial arbitrations",
      "Enforcement of arbitral awards",
    ],
    caseSample:
      "Arbitration of a construction-partnership dispute over a 32-unit complex; an award within seven months, enforced by agreement between the parties on a handover schedule.",
  },
];

/* ---------- Lawyers ---------- */

export type Vakil = { name: string; field: string; exp: number; licence: string };

export const vokala: Vakil[] = [
  { name: "Bahram Keyani", field: "Real Estate & Deed Registration", exp: 23, licence: "48210" },
  { name: "Mehri Samadi", field: "Commercial Contracts", exp: 19, licence: "38745" },
  { name: "Arash Dadgar", field: "Property Litigation", exp: 16, licence: "41203" },
  { name: "Shirin Alaed-Din", field: "Corporate Law", exp: 14, licence: "45781" },
  { name: "Hesam Ghazi-Nouri", field: "Commercial Arbitration", exp: 12, licence: "47629" },
  { name: "Leyla Moghadam", field: "Family Law", exp: 11, licence: "49012" },
  { name: "Kaveh Rastegar", field: "Employment Law", exp: 9, licence: "51247" },
  { name: "Negar Amirhosseini", field: "Intellectual Property", exp: 7, licence: "52884" },
];

export const vokalaNote =
  "Licence numbers are samples; the full list and each lawyer's record can be checked against the original licence when the engagement letter is signed.";

export type VakilTab = {
  id: string;
  name: string;
  head: string;
  rows: Array<[string, string]>;
};

export const vakilTabs: VakilTab[] = [
  {
    id: "keyani",
    name: "Bahram Keyani",
    head: "Head of the Real Estate practice",
    rows: [
      ["Education", "LL.M. in Private Law, University of Tehran"],
      ["Licence", "Attorney-at-law, Grade I; the licence number on this site is a sample: 48210"],
      ["Experience", "23 years in practice, preceded by seven years at a notary office"],
      ["Current focus", "Construction-partnership contracts, possession-restitution claims, common-charge disputes"],
      ["Working language", "Persian"],
    ],
  },
  {
    id: "samadi",
    name: "Mehri Samadi",
    head: "Head of the Commercial Contracts practice",
    rows: [
      ["Education", "Ph.D. in International Trade Law, Allameh Tabataba'i University"],
      ["Licence", "Attorney-at-law, Grade I; the licence number on this site is a sample: 38745"],
      ["Experience", "19 years; twelve of them as in-house counsel to two manufacturing companies"],
      ["Current focus", "Sale and supply agreements, shareholders' agreements, commercial debt recovery"],
      ["Working language", "Persian and English"],
    ],
  },
];

/* ---------- Legal notes ---------- */

export type Maqaleh = {
  id: string;
  title: string;
  hozeh: string;
  date: string;
  read: string;
  summary: string;
  href?: string;
};

export const maqalat: Maqaleh[] = [
  {
    id: "ejare",
    title: "Five Common Mistakes in a Commercial Lease Agreement",
    hozeh: "Commercial",
    date: "10 November 2024",
    read: "7 min",
    summary:
      "From an unspecified term to a penalty clause with no number; the five places where a lease of business premises costs the most on the day of dispute.",
    href: "/en/raahedad/maqalat/maghale-hoquq-ejare/",
  },
  {
    id: "mosharakat",
    title: "Construction-Partnership Agreements: The Clauses Usually Overlooked",
    hozeh: "Property",
    date: "3 October 2024",
    read: "6 min",
    summary:
      "The blending share, the delivery deadline and the fate of the allocated unit; three clauses that are missing or numberless in the market's ready-made forms.",
  },
  {
    id: "vafacehtezam",
    title: "Liquidated Damages: The Number That Works on the Day of Dispute",
    hozeh: "Commercial",
    date: "18 September 2024",
    read: "5 min",
    summary:
      "Why “as the parties see fit” is the worst possible wording for a damages clause, and what should stand in its place.",
  },
  {
    id: "check",
    title: "Bounced Cheques and the Enforcement Route: What to Realistically Expect",
    hozeh: "Commercial",
    date: "31 August 2024",
    read: "6 min",
    summary:
      "From the enforcement notice to third-party objection; the timeline of the route and the points where the file usually stalls.",
  },
  {
    id: "sarqofli",
    title: "Business Goodwill of Commercial Premises: Two Legal Regimes That Get Confused",
    hozeh: "Property",
    date: "23 July 2024",
    read: "5 min",
    summary:
      "Contracts governed by the 1997 landlord–tenant statute and ordinary contracts meet two different fates on the day of sale and eviction; draw the boundary in the document.",
  },
  {
    id: "davari-sakhtemani",
    title: "Arbitration in Construction Disputes: When It Is a Deliberate Choice",
    hozeh: "Arbitration",
    date: "7 July 2024",
    read: "4 min",
    summary:
      "Time, expert specialisation and confidentiality; three reasons that justify an arbitration clause in construction contracts — provided it is written properly.",
  },
];

/* ---------- Full text of the commercial-lease article ---------- */

export type ArtSection = {
  num: string;
  title: string;
  text: string[];
  ayat?: { text: string; cite: string };
};

export const maghaleEjare = {
  title: "Five Common Mistakes in a Commercial Lease Agreement",
  hozeh: "Commercial",
  date: "10 November 2024",
  read: "7 min",
  intro: [
    "The lease of business premises is the market's most expensive small contract: a business's capital, credit and years of work are tied to a document of a few pages. Most disputes we see in this practice began with one of five repeating mistakes — mistakes that were all fixable before signature, in a one-hour review.",
  ],
  sections: [
    {
      num: "01",
      title: "The term of the lease is left unspecified",
      text: [
        "Many contracts write the term with phrases such as “for as long as both parties are satisfied”. Such a document gives no clear legal footing on the day of dispute, and a tenant who has invested in decoration and equipment loses their position without any yardstick.",
        "The fix is simple: state the start and end dates on the calendar and tie renewal to a written notice period — for example, written notice of renewal thirty days before expiry.",
      ],
      ayat: {
        text: "A lease must specify its term; otherwise the lease is void.",
        cite: "Article 468 of the Civil Code",
      },
    },
    {
      num: "02",
      title: "The business-goodwill position is left ambiguous",
      text: [
        "Business goodwill (sar-qofli) has two different regimes, and mixing the two has produced most commercial-lease litigation. In a contract governed by the 1997 Landlord and Tenant Relations Act, the goodwill passes from lessor to tenant; in other contracts only the right to trade and to profit is at stake. If the document does not say which regime governs, then at expiry or on sale each side tells its own story.",
        "A goodwill clause needs three things: the governing regime, an agreed price for the transfer, and who may transfer to whom, with whose consent.",
      ],
    },
    {
      num: "03",
      title: "The penalty clause has no number",
      text: [
        "A damages clause reading “damages as determined by the parties or the hearing authority” is practically ineffective. The authority needs a number to compute damages, and the absence of a number means years of expert argument.",
        "Write a number for both directions: how much per day for a delayed handover, how much for delayed payment. A large number is not frightening; an undefined number is expensive.",
      ],
    },
    {
      num: "04",
      title: "The property's running costs are left ownerless",
      text: [
        "Building service charges, municipal dues, major repairs and property tax — in the market's ready-made contracts these four headings usually get a single line: “costs are on the tenant”. If the cooling system or the lift needs a major overhaul, the contract has no answer and negotiation starts again from zero.",
        "Write the costs in two columns: who bears routine maintenance, and who bears capital and major repairs. For borderline cases, sign a separate annex.",
      ],
    },
    {
      num: "05",
      title: "The termination right has no yardstick",
      text: [
        "A clause reading “either party may terminate at any time” makes the document worthless; for a tenant who has put equipment and the goodwill of a trade into the premises, one-sided termination means losing the investment with no clear compensation.",
        "Give termination discipline: which breach, with what cure period, and after that with what written formalities. A cure period does more than any other clause to keep a file out of court.",
      ],
    },
  ] as ArtSection[],
  closing: [
    "None of these five items is complicated; all of them can be fixed in a single review meeting. If a lease of business premises is ahead of you, review it with us before you sign; the cost of that review is a small figure beside the cost of a lease dispute.",
  ],
};

/* ---------- Consultation fee table ---------- */

/* Latin-digit Toman formatter for the English tree. */
export const tomanEn = (n: number) => n.toLocaleString("en-US") + " Toman";

export const tarife = [
  {
    service: "First meeting, in person",
    dur: "45 minutes",
    price: tomanEn(2500000),
    note: "Includes a written estimate of your case-package cost",
  },
  {
    service: "First meeting, online",
    dur: "30 minutes",
    price: tomanEn(1500000),
    note: "For clients outside Tehran",
  },
  {
    service: "Document review before the first meeting",
    dur: "Up to ten pages",
    price: "No charge",
    note: "Send scanned documents when you submit the request",
  },
  {
    service: "Drafting a property contract",
    dur: "Work package",
    price: "From " + tomanEn(6000000),
    note: "Depending on the number of annexes and revision rounds",
  },
  {
    service: "Drafting a commercial contract",
    dur: "Work package",
    price: "From " + tomanEn(9000000),
    note: "Includes two feedback rounds before signature",
  },
  {
    service: "Filing and pursuing a case",
    dur: "Staged package",
    price: "Per the first-meeting estimate",
    note: "Staged payments with a monthly report",
  },
];

export const tarifeNote =
  "The figures in this table are samples; the final fee is set in the engagement letter on the basis of the Bar Association's approved tariff.";

export const hozhOptions = [
  "Real Estate & Deed Registration",
  "Commercial Contracts",
  "Family",
  "Employment",
  "Intellectual Property",
  "Arbitration",
  "Not sure yet",
];

/* ---------- Page metadata ---------- */

export const pageMetaMap = {
  home: {
    title: "Raah-e Dad Law Institute — Real Estate & Commercial Contracts, Tehran",
    description:
      "Real estate and commercial contract counsel in Tehran; the first meeting comes with a written estimate of your case-package cost.",
  },
  hozhHa: {
    title: "Practice Areas — Raah-e Dad Law Institute",
    description: "The six legal practices of Raah-e Dad, with two core focuses: real estate and commercial contracts.",
  },
  amlak: {
    title: "Real Estate & Deed Registration — a Raah-e Dad Practice",
    description:
      "Deed review, preliminary sale agreements, construction partnerships and possession-restitution claims; the real-estate practice of the Raah-e Dad Law Institute.",
  },
  tejarib: {
    title: "Commercial Contracts — a Raah-e Dad Practice",
    description:
      "Drafting sale, supply and agency agreements, shareholders' agreements and commercial debt recovery.",
  },
  vokala: {
    title: "Lawyers & Consultants — Raah-e Dad Law Institute",
    description: "The eight lawyers of the Raah-e Dad Law Institute with their practice area, experience and licence number.",
  },
  maqalat: {
    title: "Legal Notes — Raah-e Dad Law Institute",
    description: "Practical notes on contracts, commercial leases, arbitration and real estate.",
  },
  maghale: {
    title: "Five Common Mistakes in a Commercial Lease Agreement — a Raah-e Dad Note",
    description:
      "From an unspecified term to a penalty clause with no number; five repeating mistakes in leasing business premises and how to fix each one.",
  },
  moshavere: {
    title: "Book the First Meeting — Raah-e Dad Law Institute",
    description:
      "Book a first consultation with a written estimate of your case-package cost, plus the institute's fee table.",
  },
} as const;
