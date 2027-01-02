/* content.en.ts — English tree of Harakaat Studio (translated mirror of content.ts).
 * All user-visible copy lives here; the EN JSX reads from this file.
 * Numbers are identical to the Persian tree, in Latin digits.
 * Internal links are prefixed with /en and image paths stay unchanged. */

export const brand = {
  name: "Harakaat Studio",
  short: "Harakaat",
  tagline: "45 minutes, no noise.",
  audience: "Working professionals, ages 25 to 45",
};

export const nav = [
  { href: "/en/harakaat/", label: "Home" },
  { href: "/en/harakaat/classes/", label: "Classes" },
  { href: "/en/harakaat/coaches/", label: "Coaches" },
  { href: "/en/harakaat/schedule/", label: "Schedule" },
  { href: "/en/harakaat/plans/", label: "Plans" },
];

export const hero = {
  kicker: "A fitness studio for working professionals — Saadat Abad, Tehran",
  titleLime: "45 minutes,",
  titleRest: "no noise.",
  lead:
    "Two halls, 230 square meters, group classes capped at 12. Come early, before the office, or after the workday; a fixed weekly schedule you can build your week around.",
  meta: [
    "Strength, cardio and mobility",
    "Open seven days a week, 6:30 to 21:00",
    "The same coach for every class",
  ],
  image: {
    src: "/img/harakaat/hero-class.webp",
    alt: "A group kettlebell class in the dark training hall of Harakaat Studio",
    caption: "Hall one, the 18:00 slot — Kettlebell 45",
  },
  primaryCta: { href: "/en/harakaat/schedule/", label: "See the weekly schedule" },
  secondaryCta: { href: "/en/harakaat/contact/", label: "Trial session" },
};

export const stats = [
  { n: "230", label: "Square meters across two halls" },
  { n: "12", label: "People, maximum per class" },
  { n: "45", label: "Minutes in every session" },
  { n: "6:30", label: "Start of the first morning slot" },
];

/* ---------- Classes ---------- */

export type ClassType = "Strength" | "Cardio" | "Mobility";
export type ClassLevel = "Beginner" | "Intermediate" | "Advanced";

export const classTypes: Array<"All" | ClassType> = ["All", "Strength", "Cardio", "Mobility"];
export const classLevels: Array<"All" | ClassLevel> = ["All", "Beginner", "Intermediate", "Advanced"];
export const levelOrder: ClassLevel[] = ["Beginner", "Intermediate", "Advanced"];

export type HClass = {
  id: string;
  name: string;
  type: ClassType;
  level: ClassLevel;
  coach: string;
  focus: string;
  detailHref?: string;
};

export const classes: HClass[] = [
  {
    id: "strength-45",
    name: "Strength 45",
    type: "Strength",
    level: "Intermediate",
    coach: "Arash Samadi",
    focus: "Squat, press and deadlift with free weights; form before load.",
    detailHref: "/en/harakaat/classes/strength-45/",
  },
  {
    id: "base-form",
    name: "Foundation & Form",
    type: "Strength",
    level: "Beginner",
    coach: "Elham Rostami",
    focus: "Foundational patterns with bodyweight and bands; built for starting from zero.",
  },
  {
    id: "kettlebell",
    name: "Kettlebell 45",
    type: "Strength",
    level: "Advanced",
    coach: "Arash Samadi",
    focus: "Swings, cleans and carries; breath control and pacing on the clock.",
  },
  {
    id: "hiit-morning",
    name: "Morning Intervals",
    type: "Cardio",
    level: "Intermediate",
    coach: "Saeed Tavana",
    focus: "Blocks of 40 seconds of work and 20 seconds of rest on the rower and the step.",
  },
  {
    id: "circuit-45",
    name: "Evening Circuit",
    type: "Cardio",
    level: "Advanced",
    coach: "Saeed Tavana",
    focus: "Five stations, three rounds; kettlebells, the rower and a weighted rope in one mix.",
  },
  {
    id: "mobility-flow",
    name: "Mobility Flow",
    type: "Mobility",
    level: "Intermediate",
    coach: "Negar Mehrabadi",
    focus: "Hip and spine flows with breath control; no weights.",
    detailHref: "/en/harakaat/classes/mobility-flow/",
  },
  {
    id: "recover-stretch",
    name: "Stretch & Recovery",
    type: "Mobility",
    level: "Beginner",
    coach: "Negar Mehrabadi",
    focus: "Static stretching and foam rolling; for the days between two lifting sessions.",
  },
];

/* ---------- Minute-by-minute structure of the two flagship classes ---------- */

export type ClassDetail = {
  id: string;
  name: string;
  type: ClassType;
  level: ClassLevel;
  lead: string;
  badges: string[];
  image: { src: string; alt: string; caption: string };
  blocks: Array<{ time: string; title: string; text: string }>;
  who: string[];
  bring: string[];
  coach: string;
  coachNote: string;
  daysNote: string;
};

export const classDetails: Record<"strength-45" | "mobility-flow", ClassDetail> = {
  "strength-45": {
    id: "strength-45",
    name: "Strength 45",
    type: "Strength",
    level: "Intermediate",
    lead:
      "One free-weight session built around three main lifts; a joint-by-joint warm-up, a five-set main block and an accessory circuit. Load goes up when your form earns it — not when a chart says so.",
    badges: ["Strength", "Intermediate", "45 minutes", "Up to 12 people", "Hall one"],
    image: {
      src: "/img/harakaat/kettlebell.webp",
      alt: "Cast-iron kettlebells on a wooden platform next to a lime chalk bucket",
      caption: "Accessory circuit equipment, Hall one",
    },
    blocks: [
      {
        time: "0–5",
        title: "Joint warm-up",
        text: "A brisk lap of the hall, joint-by-joint circles from wrists to ankles and a couple of sets of bodyweight squats.",
      },
      {
        time: "5–15",
        title: "Band activation",
        text: "Band work for shoulders and hips; two light sets of goblet squats to set your stance width and squat path.",
      },
      {
        time: "15–35",
        title: "Main block",
        text: "Squat or press, five sets with 90 seconds of rest. The load only moves up once the last two reps close with clean form.",
      },
      {
        time: "35–42",
        title: "Accessory circuit",
        text: "Three short rounds: plank, single-leg Romanian deadlift and face pulls; log the weight and reps on your own card each round.",
      },
      {
        time: "42–45",
        title: "Cool-down",
        text: "A short static stretch and 4-in 4-out breathing; your training card is signed on the spot and stays in the hall rack.",
      },
    ],
    who: [
      "Working professionals with at least three months of consistent training who now want free weights",
      "People who know their squat and press form and want the load to progress on a plan",
      "Anyone back from an injury with a doctor's clearance, with the coach briefed every single session",
    ],
    bring: [
      "Indoor trainers with a firm toe box and a low heel",
      "Your own towel and a bottle of water",
      "No belt required; if you own one, the coach checks how you use it first",
    ],
    coach: "Arash Samadi",
    coachNote:
      "The goal is not the most exhausting session of your month; the goal is lifting, with clean form this week, the weight you lifted with sloppy form last week.",
    daysNote: "Saturday, Monday and Wednesday — the 06:30, 07:30, 17:00 and 19:00 slots in Hall one.",
  },
  "mobility-flow": {
    id: "mobility-flow",
    name: "Mobility Flow",
    type: "Mobility",
    level: "Intermediate",
    lead:
      "Continuous flows for the hips, spine and shoulders; no weights, just breath control. Built for people who spend their day at a desk and watch their range of motion shrink a little every year.",
    badges: ["Mobility", "Intermediate", "45 minutes", "Up to 12 people", "Hall two"],
    image: {
      src: "/img/harakaat/coach-mobility.webp",
      alt: "A coach demonstrating a hip stretch on a mat, seen from the side in low light",
      caption: "Active work on hip range, Hall two",
    },
    blocks: [
      {
        time: "0–8",
        title: "Switch-on",
        text: "Walking arcs across the hall, circles for the wrists, knees and neck; the last two minutes are diaphragmatic breathing on your back.",
      },
      {
        time: "8–20",
        title: "Hip flow",
        text: "90/90 transitions, hip openers and paired-knee stretches; we do not stop between positions — the transition itself is part of the work.",
      },
      {
        time: "20–35",
        title: "Spine flow",
        text: "Standing cat-cow, seated rotations and roll-assisted twists; three full breaths per position, counted out loud.",
      },
      {
        time: "35–42",
        title: "Active work",
        text: "Isometric holds at the end of your range; three 20-second reps with equal rest and no hand pressure.",
      },
      {
        time: "42–45",
        title: "Coming back",
        text: "On your back, belly breathing and a note of today's range on your card; you compare week to week with yourself, not with anyone else.",
      },
    ],
    who: [
      "Working professionals with a desk-tired lower back and shoulders",
      "People whose hips stop them from reaching depth in the squat",
      "Strength trainees who want one recovery day between lifting sessions",
    ],
    bring: [
      "Comfortable clothes that do not restrict your range of motion",
      "Thick socks; we work on the studio mats",
      "Nothing special to bring — rollers and bands are in the hall",
    ],
    coach: "Negar Mehrabadi",
    coachNote:
      "Mobility is not measured on a pain scale; it is measured by the range you will need at your desk tomorrow morning.",
    daysNote: "One to two slots a day, mostly 06:30 and 18:00 in Hall two.",
  },
};

/* ---------- Coaches ---------- */

export type Coach = {
  id: string;
  name: string;
  field: string;
  certs: string[];
  since: string;
  teaches: string[];
  note: string;
};

export const coaches: Coach[] = [
  {
    id: "arash",
    name: "Arash Samadi",
    field: "Strength",
    certs: ["Certified bodybuilding coach", "Course in bar mechanics and training program design"],
    since: "2015",
    teaches: ["Strength 45", "Kettlebell 45"],
    note:
      "Has coached groups of six to twelve since 2015. His one rule in the hall is simple: the load goes up when two back-to-back reps hold their form, not when the chart says so.",
  },
  {
    id: "negar",
    name: "Negar Mehrabadi",
    field: "Mobility",
    certs: ["BSc in exercise physiology", "Movement analysis certification"],
    since: "2018",
    teaches: ["Mobility Flow", "Stretch & Recovery"],
    note:
      "Her focus is the lower back and hips of people who sit at a desk all day. She measures range in breath counts, not hand pressure; every session ends with a short tracking card.",
  },
  {
    id: "saeed",
    name: "Saeed Tavana",
    field: "Cardio",
    certs: ["NASM-CPT", "Interval programming course"],
    since: "2017",
    teaches: ["Morning Intervals", "Evening Circuit"],
    note:
      "Has run two city half-marathons and builds his blocks so that you can still show up at work the next morning. Intensity at each station is set with the talk test.",
  },
  {
    id: "elham",
    name: "Elham Rostami",
    field: "Foundation strength",
    certs: ["BSc in sport sciences", "Small-group coaching certification"],
    since: "2020",
    teaches: ["Foundation & Form"],
    note:
      "Over the first three sessions she films your form and writes a short four-week plan. Most of her clients move up to Strength 45 after two months.",
  },
];

/* ---------- Weekly schedule ---------- */

export const days = ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

export const trialTimes = [
  "06:30",
  "07:30",
  "09:00",
  "10:30",
  "12:15",
  "17:00",
  "18:00",
  "18:30",
  "19:00",
  "20:00",
];

export type Slot = {
  key: string;
  dayIdx: number;
  day: string;
  time: string;
  className: string;
  coach: string;
  room: string;
  cap: number;
  base: number;
};

/* [day, time, class, coach, hall, baseline seats taken] */
type RawSlot = [number, string, string, string, 1 | 2, number];

const rawSlots: RawSlot[] = [
  // Saturday
  [0, "06:30", "Morning Intervals", "Saeed Tavana", 1, 8],
  [0, "06:30", "Mobility Flow", "Negar Mehrabadi", 2, 6],
  [0, "07:30", "Strength 45", "Arash Samadi", 1, 10],
  [0, "09:00", "Foundation & Form", "Elham Rostami", 1, 4],
  [0, "12:15", "Stretch & Recovery", "Negar Mehrabadi", 2, 3],
  [0, "17:00", "Strength 45", "Arash Samadi", 1, 12],
  [0, "18:00", "Kettlebell 45", "Arash Samadi", 1, 9],
  [0, "18:00", "Mobility Flow", "Negar Mehrabadi", 2, 5],
  [0, "19:00", "Evening Circuit", "Saeed Tavana", 1, 7],
  [0, "20:00", "Stretch & Recovery", "Negar Mehrabadi", 2, 2],
  // Sunday
  [1, "06:30", "Strength 45", "Arash Samadi", 1, 7],
  [1, "07:30", "Morning Intervals", "Saeed Tavana", 1, 11],
  [1, "09:00", "Mobility Flow", "Negar Mehrabadi", 2, 4],
  [1, "12:15", "Foundation & Form", "Elham Rostami", 1, 5],
  [1, "17:00", "Evening Circuit", "Saeed Tavana", 1, 10],
  [1, "18:00", "Strength 45", "Arash Samadi", 1, 6],
  [1, "19:00", "Stretch & Recovery", "Negar Mehrabadi", 2, 3],
  [1, "20:00", "Foundation & Form", "Elham Rostami", 1, 1],
  // Monday
  [2, "06:30", "Morning Intervals", "Saeed Tavana", 1, 9],
  [2, "06:30", "Mobility Flow", "Negar Mehrabadi", 2, 5],
  [2, "07:30", "Strength 45", "Arash Samadi", 1, 12],
  [2, "09:00", "Stretch & Recovery", "Negar Mehrabadi", 2, 2],
  [2, "12:15", "Kettlebell 45", "Arash Samadi", 1, 8],
  [2, "17:00", "Foundation & Form", "Elham Rostami", 1, 4],
  [2, "18:00", "Evening Circuit", "Saeed Tavana", 1, 11],
  [2, "18:00", "Mobility Flow", "Negar Mehrabadi", 2, 6],
  [2, "19:00", "Strength 45", "Arash Samadi", 1, 8],
  [2, "20:00", "Stretch & Recovery", "Negar Mehrabadi", 2, 0],
  // Tuesday
  [3, "06:30", "Strength 45", "Arash Samadi", 1, 6],
  [3, "07:30", "Mobility Flow", "Negar Mehrabadi", 2, 4],
  [3, "09:00", "Morning Intervals", "Saeed Tavana", 1, 10],
  [3, "12:15", "Foundation & Form", "Elham Rostami", 1, 3],
  [3, "17:00", "Kettlebell 45", "Arash Samadi", 1, 9],
  [3, "18:00", "Strength 45", "Arash Samadi", 1, 12],
  [3, "18:00", "Stretch & Recovery", "Negar Mehrabadi", 2, 5],
  [3, "19:00", "Evening Circuit", "Saeed Tavana", 1, 7],
  // Wednesday
  [4, "06:30", "Morning Intervals", "Saeed Tavana", 1, 8],
  [4, "06:30", "Mobility Flow", "Negar Mehrabadi", 2, 7],
  [4, "07:30", "Strength 45", "Arash Samadi", 1, 11],
  [4, "09:00", "Foundation & Form", "Elham Rostami", 1, 2],
  [4, "12:15", "Stretch & Recovery", "Negar Mehrabadi", 2, 4],
  [4, "17:00", "Strength 45", "Arash Samadi", 1, 5],
  [4, "18:00", "Kettlebell 45", "Arash Samadi", 1, 10],
  [4, "19:00", "Evening Circuit", "Saeed Tavana", 1, 12],
  [4, "20:00", "Stretch & Recovery", "Negar Mehrabadi", 2, 1],
  // Thursday
  [5, "06:30", "Strength 45", "Arash Samadi", 1, 7],
  [5, "07:30", "Morning Intervals", "Saeed Tavana", 1, 6],
  [5, "09:00", "Mobility Flow", "Negar Mehrabadi", 2, 3],
  [5, "12:15", "Foundation & Form", "Elham Rostami", 1, 4],
  [5, "17:00", "Kettlebell 45", "Arash Samadi", 1, 8],
  [5, "18:00", "Evening Circuit", "Saeed Tavana", 1, 9],
  [5, "19:00", "Stretch & Recovery", "Negar Mehrabadi", 2, 2],
  // Friday
  [6, "09:00", "Strength 45", "Arash Samadi", 1, 10],
  [6, "10:30", "Mobility Flow", "Negar Mehrabadi", 2, 5],
  [6, "17:00", "Evening Circuit", "Saeed Tavana", 1, 6],
  [6, "18:30", "Stretch & Recovery", "Negar Mehrabadi", 2, 3],
];

export const slots: Slot[] = rawSlots.map(([dayIdx, time, className, coach, room, base]) => ({
  key: `d${dayIdx}-${time.replace(":", "")}-${room}`,
  dayIdx,
  day: days[dayIdx],
  time,
  className,
  coach,
  room: room === 1 ? "Hall 1" : "Hall 2",
  cap: 12,
  base,
}));

export const slotsByDay: Slot[][] = days.map((_, i) =>
  slots.filter((s) => s.dayIdx === i),
);

export function slotCountFor(className: string): number {
  return slots.filter((s) => s.className === className).length;
}

/* ---------- Plans ---------- */

export type Plan = {
  id: string;
  name: string;
  price: number;
  sessions: string;
  note: string;
};

export const plans: Plan[] = [
  {
    id: "p4",
    name: "Four sessions",
    price: 1280000,
    sessions: "4 sessions a month",
    note: "To get started and fit training around your working hours",
  },
  {
    id: "p8",
    name: "Eight sessions",
    price: 2240000,
    sessions: "8 sessions a month",
    note: "Two fixed slots a week, on the two days you pick",
  },
  {
    id: "pun",
    name: "Unlimited",
    price: 3750000,
    sessions: "All classes",
    note: "For anyone training four days a week or more",
  },
];

export const planFeatures: Array<{ label: string; values: [string, string, string] }> = [
  { label: "Sessions per month", values: ["4 sessions", "8 sessions", "All classes"] },
  { label: "Day & time lock-in", values: ["Flexible", "Two fixed days", "Flexible"] },
  {
    label: "Assessment & movement analysis session",
    values: ["Not included", "Once at the start", "Once every three months"],
  },
  { label: "Slot changes per month", values: ["Up to 2", "Up to 4", "Unlimited"] },
  { label: "Membership hold", values: ["Up to 2 weeks", "Up to 3 weeks", "Up to 4 weeks"] },
  { label: "Online slot booking", values: ["Included", "Included", "Included"] },
];

/* ---------- House rules ---------- */

export const rules = [
  {
    n: "01",
    title: "On time",
    text: "Be in the hall five minutes before the start; entry after minute ten only with the coach's OK, and without disrupting the main block.",
  },
  {
    n: "02",
    title: "Capacity of 12",
    text: "We never take more than 12 people into a class. Book up to two hours before the start and cancel up to one hour before, without losing a membership session.",
  },
  {
    n: "03",
    title: "Trial session",
    text: "One per person. Before the class, the coach runs a short conversation about your level and background and suggests the right class.",
  },
  {
    n: "04",
    title: "Shoes & towels",
    text: "Indoor trainers kept separate from street shoes, plus your own towel. No barefoot training in the weight hall.",
  },
];

/* ---------- Contact ---------- */

export const contactInfo = {
  address: "Tehran, Saadat Abad, Darya Blvd., corner of Sadeghi St., No. 22, lower ground floor",
  phone: "021-88774560",
  phoneHref: "tel:+982188774560",
  email: "salam@harakaat.studio",
  hours: "Saturday to Friday, 6:30 to 21:00",
  bring: "For the trial session: indoor trainers, a towel and a bottle of water.",
  image: {
    src: "/img/harakaat/studio-space.webp",
    alt: "Studio interior with a dumbbell rack, rubber flooring and a concrete wall",
    caption: "Hall one, the free-weight rack",
  },
};

/* ---------- Money ---------- */

export const tomanEn = (n: number) => n.toLocaleString("en-US") + " Toman";

/* ---------- Metadata ---------- */

export const pageMetaMap = {
  home: {
    title: "Harakaat Studio | 45-minute strength, cardio and mobility classes",
    description:
      "Harakaat Studio; two halls in Saadat Abad, Tehran, group classes capped at 12 people, seven days a week from 6:30 to 21:00.",
  },
  classes: {
    title: "Classes & levels — Harakaat Studio",
    description:
      "Seven classes across strength, cardio and mobility; all 45 minutes, capped at 12 people, with filters by type and level.",
  },
  strength45: {
    title: "Strength 45, the minute-by-minute session — Harakaat Studio",
    description:
      "The 45-minute structure of Strength 45: joint warm-up, band activation, a five-set main block, an accessory circuit and a cool-down.",
  },
  mobilityFlow: {
    title: "Mobility Flow, the minute-by-minute session — Harakaat Studio",
    description:
      "The 45-minute structure of Mobility Flow: switch-on, hip flow, spine flow, active end-range work and coming back.",
  },
  coaches: {
    title: "Coaches — Harakaat Studio",
    description:
      "The four coaches of Harakaat Studio and the classes each one leads; certifications are reviewed every two years.",
  },
  schedule: {
    title: "Weekly schedule, 45 minutes, no noise — Harakaat Studio",
    description:
      "The weekly schedule of Harakaat Studio; seven days a week from 6:30 to 21:00, online slot booking with a 12-person capacity.",
  },
  plans: {
    title: "Membership plans — Harakaat Studio",
    description:
      "Compare the three monthly plans of Harakaat Studio; four sessions, eight sessions and unlimited, with online slot booking.",
  },
  contact: {
    title: "Trial session — Harakaat Studio",
    description:
      "Book a trial session at Harakaat Studio; 45 minutes free in one of the classes, with a tracking code and a phone confirmation.",
  },
} as const;
