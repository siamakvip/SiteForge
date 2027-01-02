/* content.en.ts — all copy and data of Tandarost Clinic, English tree.
 * Translated mirror of content.ts: same exports and shapes, natural English
 * healthcare copy. Numbers are identical to the Persian tree, in Latin digits.
 * This module is pure (no client boundary) and safe for both server and client. */

/* ---------- Server-safe formatters ---------- */

export const tomanEn = (n: number) => n.toLocaleString("en-US") + " Toman";

/* ---------- Brand ---------- */

export const brand = {
  name: "Tandarost Clinic",
  short: "Tandarost",
  tagline: "Appointments without queues, transparent fees, west Tehran",
  since: 2015,
  promises: [
    {
      title: "Once booked, your slot is yours",
      text: "Your time is a real reservation; cancelled only at your own request and up to 24 hours in advance.",
    },
    {
      title: "Every lab result is explained",
      text: "We walk through the report with you; for every out-of-range value, the next step is clear.",
    },
    {
      title: "Fees are stated before your visit",
      text: "Tariffs live on this site; reception also confirms the final amount before you pay.",
    },
  ],
};

/* ---------- Navigation ---------- */

export const nav = [
  { href: "/en/tandarost/", label: "Home" },
  { href: "/en/tandarost/services/", label: "Services" },
  { href: "/en/tandarost/doctors/", label: "Doctors" },
  { href: "/en/tandarost/faq-tarife/", label: "FAQ & fees" },
  { href: "/en/tandarost/about/", label: "About the clinic" },
];

/* ---------- Home page ---------- */

export const hero = {
  kicker: "A multi-specialty clinic in Saadat Abad",
  titleA: "An appointment without the queue,",
  titleB: "the fee known in advance.",
  lead:
    "Tandarost Clinic in west Tehran: internal medicine, dermatology, nutrition, psychology and a laboratory under one roof. Before your appointment you know what you pay and why, and after your lab tests we walk you through every number.",
  meta: [
    "9 doctors and specialists",
    "Reception Saturday to Wednesday, 8 am to 8 pm",
    "In Saadat Abad since 2015",
  ],
  image: {
    src: "/img/tandarost/hero-clinic.webp",
    alt: "The Tandarost Clinic reception; wooden front desk and bright walls",
  },
  caption: "The reception of Tandarost Clinic, Saadat Abad",
};

export const stepsPath = [
  {
    num: "01",
    title: "Specialty & doctor",
    text: "Pick one of the clinic's five specialties, then the service and doctor; each doctor's consultation fee is written right there.",
  },
  {
    num: "02",
    title: "Day & time",
    text: "A two-week calendar with selectable slots; taken slots are closed in advance and cannot be picked.",
  },
  {
    num: "03",
    title: "Confirmation & code",
    text: "You leave your name and mobile number and receive a booking code; with that code, rescheduling or cancelling stays simple.",
  },
];

/* ---------- Specialties ---------- */

export type SpecId = "dakheli" | "poost" | "taghzie" | "ravanshenasi" | "azmayeshgah";

export type SubService = {
  title: string;
  text: string;
  price?: string;
};

export type Specialty = {
  id: SpecId;
  title: string;
  blurb: string;
  /** Consultation fee in Toman; null means it depends on the service */
  fee: number | null;
  feeNote?: string;
  subs: SubService[];
  detail?: { href: string; label: string };
};

export const specialties: Specialty[] = [
  {
    id: "dakheli",
    title: "Internal Medicine",
    blurb:
      "Blood pressure, diabetes, thyroid and digestive problems; steady follow-up with a fixed record at the clinic, not a pile of loose papers in your bag.",
    fee: 450000,
    subs: [
      {
        title: "General internal-medicine consultation",
        text: "Review of your symptoms, cautious prescribing and lab tests where needed; a consultation lasts about 20 minutes.",
        price: tomanEn(450000),
      },
      {
        title: "Chronic disease follow-up",
        text: "For blood pressure and diabetes, a review every three months with your previous lab results compared; medication is adjusted only by the doctor.",
        price: tomanEn(450000),
      },
      {
        title: "Thyroid and digestive work-up",
        text: "Interpretation of hormone tests, and ultrasound or endoscopy requests where necessary.",
        price: tomanEn(450000),
      },
    ],
  },
  {
    id: "poost",
    title: "Dermatology",
    blurb:
      "Acne and pigmentation treatment, dermoscopy of moles and laser hair removal; every treatment plan starts with an assessment, not a promise.",
    fee: 750000,
    detail: { href: "/en/tandarost/services/post-daramad/", label: "Full dermatology page" },
    subs: [
      {
        title: "Dermatology consultation",
        text: "Examination of skin, hair and nails; diagnosis and a treatment path with the options and their limits spelled out.",
        price: tomanEn(750000),
      },
      {
        title: "Dermoscopy of moles and lesions",
        text: "Examination with a dermatoscope to separate low-risk from high-risk moles; a suspicious lesion is referred for biopsy.",
        price: tomanEn(980000),
      },
      {
        title: "Acne and pigmentation treatment",
        text: "A step-by-step plan with monthly reviews; medicines and products are prescribed only as far as needed.",
        price: tomanEn(750000),
      },
      {
        title: "Laser hair removal",
        text: "The first session assesses your skin and hair type; the session count is an estimate and no result is guaranteed.",
        price: "The fee per session is stated before you start",
      },
    ],
  },
  {
    id: "taghzie",
    title: "Nutrition",
    blurb:
      "A meal plan built on your lab results and lifestyle; for weight loss, diabetes, fatty liver and pregnancy.",
    fee: 520000,
    subs: [
      {
        title: "First consultation & meal plan",
        text: "A session of about 45 minutes: your food history, your lab results, and a realistic plan that fits your own kitchen.",
        price: tomanEn(520000),
      },
      {
        title: "Monthly follow-up",
        text: "Review of weight and lab results and an adjusted plan; no needlessly restrictive diets.",
        price: tomanEn(520000),
      },
      {
        title: "Sports nutrition & special periods",
        text: "Planning for athletes, pregnancy and breastfeeding; coordinated with your treating doctor if you have an underlying condition.",
        price: tomanEn(520000),
      },
    ],
  },
  {
    id: "ravanshenasi",
    title: "Psychology",
    blurb:
      "Cognitive behavioural therapy, individual counselling and couples therapy; 45-minute sessions in the soundproofed rooms on the third floor.",
    fee: 890000,
    feeNote:
      "Each 45-minute session: 890,000 Toman; the first session includes an assessment interview.",
    subs: [
      {
        title: "Cognitive behavioural therapy (CBT)",
        text: "For anxiety, mild to moderate depression and obsessive-compulsive disorder; the work between sessions is defined and reviewed weekly.",
        price: tomanEn(890000) + " per session",
      },
      {
        title: "Couples therapy",
        text: "Joint sessions focused on communication patterns; both partners take part in setting the goals of the sessions.",
        price: tomanEn(890000) + " per session",
      },
      {
        title: "Individual counselling",
        text: "For work stress, major decisions and transitional periods of life; the number of sessions is up to you.",
        price: tomanEn(890000) + " per session",
      },
    ],
  },
  {
    id: "azmayeshgah",
    title: "Laboratory",
    blurb:
      "Fasting sampling until 10 am, routine results within 24 hours, and a review of every report with a specialist; no lab result is handed over unexplained.",
    fee: null,
    feeNote:
      "Each test is charged per the fee list; the amount is announced at reception before sampling.",
    detail: { href: "/en/tandarost/services/checkup-salaneh/", label: "Annual check-up packages" },
    subs: [
      {
        title: "Blood & urine sampling",
        text: "Saturday to Wednesday, 7:30 to 10 am for fasting tests; you can also walk in without an appointment.",
      },
      {
        title: "Screening & annual check-up",
        text: "We keep two ready-made packages; the items and fees of each are listed on the annual check-up page.",
      },
      {
        title: "Lab results review",
        text: "You read the report with a laboratory specialist; every value outside its range is explained.",
        price: tomanEn(450000),
      },
    ],
  },
];

/* ---------- Doctors ---------- */

export type DayName = "Saturday" | "Sunday" | "Monday" | "Tuesday" | "Wednesday";

export type Doctor = {
  id: string;
  name: string;
  specId: SpecId;
  role: string;
  days: DayName[];
  fee: number;
};

export const doctors: Doctor[] = [
  {
    id: "mohammadi",
    name: "Dr. Sara Mohammadi",
    specId: "dakheli",
    role: "Internal medicine specialist, the clinic's medical director",
    days: ["Saturday", "Monday", "Wednesday"],
    fee: 450000,
  },
  {
    id: "ghasemi",
    name: "Dr. Amir Ghasemi",
    specId: "dakheli",
    role: "Internal medicine specialist, chronic disease follow-up",
    days: ["Sunday", "Tuesday"],
    fee: 450000,
  },
  {
    id: "rostami",
    name: "Dr. Leila Rostami",
    specId: "poost",
    role: "Dermatologist, acne and pigmentation treatment",
    days: ["Saturday", "Sunday", "Tuesday"],
    fee: 750000,
  },
  {
    id: "kaviani",
    name: "Dr. Bahram Kaviani",
    specId: "poost",
    role: "Dermatologist, dermoscopy and laser",
    days: ["Monday", "Wednesday"],
    fee: 750000,
  },
  {
    id: "tavakoli",
    name: "Mahsa Tavakoli",
    specId: "taghzie",
    role: "Senior nutrition specialist",
    days: ["Saturday", "Wednesday"],
    fee: 520000,
  },
  {
    id: "hemmatpour",
    name: "Ali Hemmatpour",
    specId: "taghzie",
    role: "Clinical nutrition specialist",
    days: ["Sunday", "Monday"],
    fee: 520000,
  },
  {
    id: "soleymani",
    name: "Negar Soleymani",
    specId: "ravanshenasi",
    role: "Clinical psychologist, cognitive behavioural therapy",
    days: ["Monday", "Tuesday", "Wednesday"],
    fee: 890000,
  },
  {
    id: "afshar",
    name: "Reza Afshar",
    specId: "ravanshenasi",
    role: "Psychologist, couples therapy",
    days: ["Saturday", "Sunday"],
    fee: 890000,
  },
  {
    id: "esmaeili",
    name: "Maryam Esmaeili",
    specId: "azmayeshgah",
    role: "Senior biochemist, laboratory technical manager",
    days: ["Saturday", "Monday", "Tuesday", "Wednesday"],
    fee: 450000,
  },
];

/* ---------- Booking slots ---------- */

export const slotTimes: Record<SpecId, string[]> = {
  dakheli: ["9:00", "9:30", "10:00", "10:30", "11:00", "11:30", "16:30", "17:00", "17:30", "18:00"],
  poost: ["9:30", "10:00", "10:30", "11:00", "11:30", "17:00", "17:30", "18:00", "18:30", "19:00"],
  taghzie: ["9:00", "9:30", "10:00", "10:30", "11:00", "16:00", "16:30", "17:00"],
  ravanshenasi: ["10:00", "11:00", "12:00", "15:00", "16:00", "17:00", "18:00"],
  azmayeshgah: ["7:30", "8:00", "8:30", "9:00", "9:30", "10:00"],
};

/* ---------- Annual check-up ---------- */

export const checkup = {
  title: "Annual Check-up",
  lead:
    "A check-up is not about \"finding a disease\"; it is about knowing where you stand today and comparing it with last year. We keep two packages, and if you cannot decide between them, reception will guide you before you pay.",
  image: {
    src: "/img/tandarost/lab.webp",
    alt: "The clinic's laboratory bench with sample tubes and an analyser",
  },
  caption: "The Tandarost laboratory; fasting sampling until 10 am",
  packages: [
    {
      name: "Core package",
      price: 2890000,
      suitable:
        "For anyone under 40 with no underlying condition and no particular family history.",
      items: [
        "Complete blood count (CBC)",
        "Fasting blood sugar",
        "Total cholesterol, LDL and triglycerides",
        "TSH",
        "Urinalysis",
        "Resting ECG",
        "Blood pressure, height and weight measurement",
        "A 15-minute results-review session",
      ],
    },
    {
      name: "Complete package",
      price: 6400000,
      suitable:
        "For anyone over 40, with a family history of diabetes or heart disease, or whose results were borderline last year.",
      items: [
        "Everything in the Core package",
        "Liver tests (AST, ALT, ALP)",
        "Creatinine and urea",
        "HbA1c",
        "Vitamin D",
        "Full abdominal ultrasound",
        "An internal-medicine visit and a full results review with the doctor",
      ],
    },
  ],
  notes: [
    "The Complete package requires 12 hours of fasting; drinking water is allowed. Sampling runs Saturday to Wednesday, 7:30 to 10 am.",
    "The abdominal ultrasound is usually scheduled the day after sampling; the full package report takes at most 48 hours.",
    "For Complete package holders, the results-review session with the internal-medicine doctor is free.",
    "Check-up packages are not covered by insurance; you receive a full receipt.",
  ],
};

/* ---------- Dermatology service (post-daramad) ---------- */

export const skinPage = {
  title: "Skin & Hair Clinic",
  lead:
    "Skin treatment does not start with a claim; it starts with an assessment. At the first visit the dermatologist examines your skin, explains the options together with their limits, and if a treatment is not right for you, it is not offered.",
  image: {
    src: "/img/tandarost/consult-room.webp",
    alt: "The dermatology examination room with an exam bed and a wooden cabinet",
  },
  caption: "The dermatology consultation room, second floor",
  items: [
    {
      title: "Dermatology consultation",
      text: "Examination of skin, hair and nails; diagnosis and a treatment path with every option fully explained.",
    },
    {
      title: "Acne treatment",
      text: "A step-by-step plan with monthly reviews; for severe acne, coordination with the laboratory for a hormonal work-up.",
    },
    {
      title: "Dermoscopy of moles and lesions",
      text: "Examination with a dermatoscope; a suspicious lesion is referred to a partner surgery centre for biopsy.",
    },
    {
      title: "Laser hair removal",
      text: "The device is set according to your skin type; the first session is an assessment, and if laser is not right for your skin, it is not offered.",
    },
    {
      title: "Pigmentation & sun damage",
      text: "A combination of topical treatment and daily protection; realistic expectations about the speed of improvement are stated from the start.",
    },
  ],
  warn: {
    title: "A few facts about laser, before you sign up",
    lines: [
      "No laser session comes with a guaranteed result; the number of sessions you need depends on your skin and hair colour, hair thickness and your individual response.",
      "Six to eight sessions, four to six weeks apart, is the usual estimate; it is an estimate, not a promise.",
      "If the assessment session shows that laser is not suitable for your skin, we say exactly that and charge nothing.",
    ],
  },
  pricing: [
    { label: "Skin, hair & cosmetic consultation", price: 750000 },
    { label: "Dermoscopy & lesion review", price: 980000 },
  ],
  pricingNote:
    "Each laser session is priced by the area treated, and the price is given in writing before your first session; it does not change until your course is finished.",
};

/* ---------- Tariffs ---------- */

export const tariff = {
  updated: "Updated: first half of 2025",
  note: "Before every service, reception states the final amount, and it will not change without telling you.",
  rows: [
    { title: "Internal-medicine consultation", price: 450000, note: "" },
    { title: "Skin, hair & cosmetic consultation", price: 750000, note: "" },
    { title: "Dermoscopy & skin-lesion review", price: 980000, note: "" },
    { title: "Nutrition consultation & meal plan", price: 520000, note: "" },
    { title: "Psychotherapy session (45 minutes)", price: 890000, note: "" },
    {
      title: "Lab results review with a specialist",
      price: 450000,
      note: "Free for Complete check-up package holders.",
    },
  ],
  insurance: [
    "The laboratory has contracts with primary insurers; the insurer's share is calculated at reception and you pay the difference.",
    "Consultations, check-up packages, laser and psychotherapy sessions are not covered by insurance; you receive a full receipt to submit to any supplementary insurer.",
    "For medicines we issue an electronic prescription so the insurer's share is applied at the pharmacy.",
  ],
};

/* ---------- Frequently asked questions ---------- */

export type FaqItem = { id: string; cat: string; q: string; a: string };

export const faq: FaqItem[] = [
  {
    id: "f1",
    cat: "Appointments",
    q: "How do I book an appointment?",
    a: "On this site, under \"Book an appointment\": specialty, doctor, day and time, and finally your name and mobile number. If you prefer to book by phone, reception answers from 8 am.",
  },
  {
    id: "f2",
    cat: "Appointments",
    q: "What if I want to cancel my appointment?",
    a: "Up to 24 hours in advance, from \"My appointments\" or by phone. Your slot is released to the next patient immediately; late cancellations make it harder for you to book in the same week.",
  },
  {
    id: "f3",
    cat: "Appointments",
    q: "How early should I arrive for my appointment?",
    a: "About ten minutes. Reception prepares your file, and if the doctor is running late, you are told on the spot rather than left to wait.",
  },
  {
    id: "f4",
    cat: "Fees & insurance",
    q: "How much is a consultation, and where is the fee stated?",
    a: "The fee table is at the bottom of this page: from 450,000 Toman for an internal-medicine visit to 980,000 Toman for dermoscopy. The final amount is confirmed at reception before payment.",
  },
  {
    id: "f5",
    cat: "Fees & insurance",
    q: "Which services accept insurance?",
    a: "The laboratory has contracts with primary insurers and the insurer's share is calculated at reception. Consultations, check-ups, laser and psychotherapy are not covered; you receive a full receipt to follow up with a supplementary insurer.",
  },
  {
    id: "f6",
    cat: "Fees & insurance",
    q: "How does payment work?",
    a: "Cash or card at reception. For a check-up package, the full amount is stated and paid before sampling; no charge is ever added without telling you first.",
  },
  {
    id: "f7",
    cat: "Laboratory",
    q: "Do I need to fast for my lab test?",
    a: "For blood sugar and lipids, at least 10 hours of fasting is required; drinking water is fine. Fasting sampling runs Saturday to Wednesday, 7:30 to 10 am.",
  },
  {
    id: "f8",
    cat: "Laboratory",
    q: "When will my results be ready?",
    a: "Routine tests by the end of the next day; hormonal and specialised tests in two to four days. Instead of chasing results by phone, book a \"results review\" and read the report with a laboratory specialist.",
  },
  {
    id: "f9",
    cat: "Laboratory",
    q: "One of my results is slightly out of range — should I worry?",
    a: "A single out-of-range value is not necessarily illness; it depends on the trend of your previous tests, your medicines and your fasting condition. In the review session we compare every number with your situation; if a further test or a consultation is needed, we suggest it — and if it is not, we say exactly that.",
  },
  {
    id: "f10",
    cat: "Skin & laser",
    q: "How many laser hair-removal sessions will I need?",
    a: "There is no fixed number; it depends on skin and hair colour, the treated area and your individual response. Six to eight sessions, four to six weeks apart, is the usual estimate — an estimate, not a guarantee. The first session is an assessment, and if laser is not right for you, it is not offered.",
  },
  {
    id: "f11",
    cat: "Skin & laser",
    q: "How is the laser fee calculated?",
    a: "By the area being treated. The price of each area is given in writing before the first session and does not change until your course is finished.",
  },
  {
    id: "f12",
    cat: "Psychology",
    q: "What does a psychology session look like?",
    a: "45 minutes, usually once a week at the start. You decide the number of sessions with your psychologist, based on the goal of therapy; continuing or stopping is always your decision.",
  },
];

/* ---------- About the clinic ---------- */

export const about = {
  title: "About Tandarost Clinic",
  lead:
    "Tandarost opened in Saadat Abad in 2015 with two consulting rooms and a small laboratory; today nine doctors and specialists across five services work in the same alley, in a brighter building.",
  stats: [
    { value: "9", label: "doctors and specialists" },
    { value: "5", label: "specialties under one roof" },
    { value: "2015", label: "opened in Saadat Abad" },
    { value: "48 hours", label: "maximum wait for Complete check-up results" },
  ],
  story: [
    "The idea came from one repeated experience: a patient travelling twice for a single lab report and coming home with \"we'll call you later\" both times. We built Tandarost so that the path from reception to results review ends in one building, in one electronic record.",
    "Three rules have held since the first year: once booked, your slot is yours; every lab result is explained; and fees are stated before the appointment. These rules sometimes cost us profit, but they never cost us trust.",
  ],
  quote: {
    text: "We never hand over a number without explaining it; we never take a booking without stating the fee first.",
    cite: "Dr. Sara Mohammadi, the clinic's medical director",
  },
  space:
    "Our building has four floors: reception and the laboratory on the ground floor, the internal-medicine and nutrition rooms on the first, dermatology and laser on the second, and the soundproofed psychology rooms on the third. The waiting room is deliberately small; we would rather turn a long queue into an exact appointment than into extra chairs.",
  images: [
    {
      src: "/img/tandarost/doctor-fa.webp",
      alt: "The Tandarost Clinic corridor with a deep teal accent wall",
      caption: "First-floor corridor",
    },
    {
      src: "/img/tandarost/lab.webp",
      alt: "The laboratory work bench with sample tubes",
      caption: "Ground-floor laboratory",
    },
  ],
};

export const doctorsIntro = {
  lead:
    "Nine doctors and specialists across five services; each person's clinic days are fixed and every consultation fee is known in advance. If your doctor is not in on your day, see another doctor from the same service or arrange it with reception.",
};

/* ---------- Contact ---------- */

export const contact = {
  address: "Tehran, Saadat Abad, Farhang Blvd, at the corner of the 2nd alley, No. 24, ground floor",
  phone: "021-91004520",
  phoneHref: "02191004520",
  email: "info@tandarost-clinic.ir",
  hours: "Saturday to Wednesday, 8 am to 8 pm; Thursday 8 am to 1 pm; closed on Fridays",
  labHours: "Fasting sampling: Saturday to Wednesday, 7:30 to 10 am",
  parking: "Private parking on the basement level; entrance from the rear alley",
  formKinds: ["Internal medicine", "Dermatology & hair", "Nutrition", "Psychology", "Check-up & lab", "Other"],
};

/* ---------- Page metadata (9 pages) ---------- */

export const pageMetaMap = {
  home: {
    title: "Tandarost Clinic — appointments without queues, transparent fees, west Tehran",
    description:
      "Tandarost, a multi-specialty clinic in Saadat Abad: internal medicine, dermatology, nutrition, psychology and a laboratory under one roof, with three-step online booking and transparent fees.",
  },
  services: {
    title: "Services & specialties — Tandarost Clinic",
    description:
      "The clinic's five specialties: internal medicine, dermatology, nutrition, psychology and the laboratory, each with its fees and a booking link.",
  },
  checkup: {
    title: "Annual check-up — Tandarost Clinic",
    description:
      "Two annual check-up packages with item lists, fasting rules, result times and transparent fees, ending in a results-review session.",
  },
  skin: {
    title: "Skin & Hair Clinic — Tandarost Clinic",
    description:
      "The dermatology service: consultations, acne treatment, dermoscopy and laser, with realistic warnings and a written price before any course starts.",
  },
  doctors: {
    title: "Doctors & clinic days — Tandarost Clinic",
    description:
      "Nine doctors and specialists across five specialties; fixed clinic days and consultation fees known in advance.",
  },
  nobat: {
    title: "Book an appointment — Tandarost Clinic",
    description:
      "The clinic's three-step booking: specialty, doctor, day and time, with a booking code and cancellation up to 24 hours in advance.",
  },
  faq: {
    title: "FAQ & fees — Tandarost Clinic",
    description:
      "Answers to the questions patients ask most: appointments, fees, insurance, the laboratory, laser and psychotherapy, plus the clinic's fee table.",
  },
  about: {
    title: "About the clinic — Tandarost Clinic",
    description:
      "The story of Tandarost Clinic since 2015 in Saadat Abad: three fixed rules, the building and the team that explains every lab result.",
  },
  contact: {
    title: "Contact & reception — Tandarost Clinic",
    description:
      "Address, reception phone and opening hours of Tandarost Clinic in Saadat Abad, plus a message form with a reference code.",
  },
} as const;
