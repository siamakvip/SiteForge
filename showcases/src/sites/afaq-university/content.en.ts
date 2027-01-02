/* English tree of the Afaq University demo — translated mirror of content.ts.
 * All user-visible copy lives here; the EN JSX reads from this file.
 * Numbers and image paths are identical to the Persian tree, in Latin digits. */

export const brand = {
  name: "Afaq University",
  short: "Afaq",
  tagline: "Four faculties, small research done deeply; a non-profit university in Isfahan",
  since: "2010",
  city: "Isfahan",
};

export const nav = [
  { href: "/en/afaq-university/", label: "Home" },
  { href: "/en/afaq-university/faculties/", label: "Faculties" },
  { href: "/en/afaq-university/ghabul/", label: "Admissions" },
  { href: "/en/afaq-university/pajohesh/", label: "Research" },
  { href: "/en/afaq-university/akhbar/", label: "News" },
  { href: "/en/afaq-university/pardis/", label: "Campus" },
];

export const hero = {
  kicker: "A non-profit university — Isfahan",
  titleLines: ["Four faculties in Isfahan,", "small research done deeply."],
  lead:
    "Afaq University has taught undergraduates since 2010; small classes, a dedicated lab or studio for every faculty, and a transparent admissions checklist for applicants and their families.",
  stats: [
    { n: "4", label: "Faculties" },
    { n: "11", label: "Undergraduate programs" },
    { n: "2,300", label: "Students" },
    { n: "2025", label: "Admissions intake" },
  ],
  image: {
    src: "/img/afaq/hero-campus.webp",
    alt: "The main building of Afaq University in Isfahan",
    width: 1344,
    height: 768,
  },
  caption: "The main building on Chehel Sotoun Street, Isfahan — 2025 admissions open on 21 April.",
};

export const calendar = {
  title: "University calendar — the term ahead",
  items: [
    { date: "21 April 2025", label: "Undergraduate admissions registration opens" },
    { date: "8 May 2025", label: "Applicants' campus open day" },
    { date: "18 June 2025", label: "Faculty of Engineering comprehensive exam" },
    { date: "26–28 June 2025", label: "Faculty of Arts and Management interviews" },
    { date: "23 September 2025", label: "Autumn term begins; course selection opens" },
  ],
};

export type FieldProgram = {
  id: string;
  name: string;
  desc: string;
  units: string;
  dept: string;
};

export type Faculty = {
  id: string;
  num: string;
  name: string;
  sub: string;
  desc: string;
  image: { src: string; alt: string; width: number; height: number };
  fields: FieldProgram[];
  labs: Array<{ name: string; desc: string }>;
  specs: Array<[string, string]>;
  href?: string;
};

export const faculties: Faculty[] = [
  {
    id: "mohandesih",
    num: "01",
    name: "Faculty of Engineering",
    sub: "3 programs — Computer, Electrical, Civil",
    desc:
      "The largest faculty at Afaq; three specialised labs, class groups capped at 25 students, and a final project presented publicly at the end of every term.",
    image: {
      src: "/img/afaq/lab-eng.webp",
      alt: "The microcontroller lab of the Faculty of Engineering, Afaq University",
      width: 900,
      height: 675,
    },
    fields: [
      {
        id: "comp",
        name: "Computer Engineering",
        desc:
          "Focus on systems and network programming; each term includes a hands-on project on real hardware, reviewed in the microcontroller lab.",
        units: "140 units",
        dept: "Department of Computer Engineering",
      },
      {
        id: "bargh",
        name: "Electrical Engineering",
        desc:
          "Two tracks, power and electronics; the group's small lab factory gives students the chance to build circuits from the second term onward.",
        units: "142 units",
        dept: "Department of Electrical Engineering",
      },
      {
        id: "omran",
        name: "Civil Engineering",
        desc:
          "With a materials workshop and a soils lab; theses in this group usually deal with retrofitting buildings in Isfahan's older districts.",
        units: "138 units",
        dept: "Department of Civil Engineering",
      },
    ],
    labs: [
      { name: "Microcontroller & Networking Lab", desc: "12 workstations, prototyping boards and wiring test tools" },
      { name: "Materials & Soils Workshop", desc: "three test presses and strength-measuring equipment" },
      { name: "Drafting & Modelling Room", desc: "for drawing courses and student projects" },
    ],
    specs: [
      ["Founded", "2011"],
      ["Degree level", "Bachelor's — two electrical tracks"],
      ["2025 intake capacity", "180 places"],
      ["Entrance exam", "Comprehensive exam, 18 June"],
      ["Building", "Main building, 3rd and 4th floors"],
    ],
    href: "/en/afaq-university/faculties/mohandesih/",
  },
  {
    id: "honar",
    num: "02",
    name: "Faculty of Arts",
    sub: "3 programs — Graphic Design, Painting, Photography",
    desc:
      "Light-filled studios in the east wing of the campus, with a hand-printmaking studio and an analog photography darkroom — both open to students.",
    image: {
      src: "/img/afaq/art-studio.webp",
      alt: "The painting studio of the Faculty of Arts, Afaq University",
      width: 900,
      height: 675,
    },
    fields: [
      {
        id: "graphic",
        name: "Graphic Design",
        desc:
          "From visual identity to page layout; every student keeps a personal archive book that grows from the first term to graduation.",
        units: "136 units",
        dept: "Department of Graphic Design",
      },
      {
        id: "naghashi",
        name: "Painting",
        desc:
          "A weekly workshop with a life model and still life; alongside art history, a group exhibition is held in the campus gallery every year.",
        units: "136 units",
        dept: "Department of Painting",
      },
      {
        id: "akkasi",
        name: "Photography",
        desc:
          "Two terms of analog photography with the department's working darkroom; medium-format cameras are lent to third-term students.",
        units: "134 units",
        dept: "Department of Photography",
      },
    ],
    labs: [
      { name: "Print Studio", desc: "hand-pulled silkscreen and linocut with a heat press" },
      { name: "Analog Darkroom", desc: "6 paper-developing stations and a controlled enlarger" },
      { name: "Campus Gallery", desc: "an 80 m² exhibition room for term exhibitions" },
    ],
    specs: [
      ["Founded", "2013"],
      ["Degree level", "Bachelor's"],
      ["2025 intake capacity", "90 places"],
      ["Entry", "In-person interview and portfolio review, 26–28 June"],
      ["Location", "East wing of the campus, studios 1–4"],
    ],
    href: "/en/afaq-university/faculties/honar/",
  },
  {
    id: "oloom",
    num: "03",
    name: "Faculty of Science",
    sub: "3 programs — Mathematics, Physics, Biology",
    desc:
      "A small faculty on solid foundations, with a newly equipped biology lab and a maths study room that stays open late during exams.",
    image: {
      src: "/img/afaq/library.webp",
      alt: "The reading room of the Central Library, Afaq University",
      width: 900,
      height: 675,
    },
    fields: [
      {
        id: "riazi",
        name: "Mathematics",
        desc:
          "An applied track; group problem-solving projects for industrial partners around Isfahan begin in the sixth term.",
        units: "138 units",
        dept: "Department of Mathematics",
      },
      {
        id: "fizik",
        name: "Physics",
        desc:
          "Term experiments in the physics lab; thesis topics are usually shared with the physics lab of Sohravardi University.",
        units: "140 units",
        dept: "Department of Physics",
      },
      {
        id: "zist",
        name: "Biology",
        desc:
          "Lab work from the first term; each term includes a field output, such as sampling at the Gavkhouni wetland.",
        units: "136 units",
        dept: "Department of Biology",
      },
    ],
    labs: [
      { name: "Biology Lab", desc: "18 benches with microscopes and culturing equipment" },
      { name: "Physics Lab", desc: "mechanics and optics apparatus for term experiments" },
      { name: "Maths Study Room", desc: "problem-solving books and weekly question-and-answer sessions" },
    ],
    specs: [
      ["Founded", "2010"],
      ["Degree level", "Bachelor's"],
      ["2025 intake capacity", "120 places"],
      ["Entry", "Academic record review"],
      ["Location", "Science building, 1st and 2nd floors"],
    ],
  },
  {
    id: "modiriat",
    num: "04",
    name: "Faculty of Management",
    sub: "2 programs — Business, Accounting",
    desc:
      "Case-based classes; during the degree every student runs two field studies in a real Isfahan business.",
    image: {
      src: "/img/afaq/graduation.webp",
      alt: "A graduation ceremony of Afaq University in the conference hall",
      width: 900,
      height: 514,
    },
    fields: [
      {
        id: "business",
        name: "Business Administration",
        desc:
          "Weekly case studies and management simulations; at the end of the course a real business plan is presented to local cooperatives.",
        units: "134 units",
        dept: "Department of Business",
      },
      {
        id: "hesabdar",
        name: "Accounting",
        desc:
          "Training in common financial software alongside the principles; the final-term internship takes place at partner accounting offices across the city.",
        units: "132 units",
        dept: "Department of Accounting",
      },
    ],
    labs: [
      { name: "Case Study Room", desc: "a subject library of some 900 Persian-language case reports" },
      { name: "Financial Simulation Suite", desc: "workstations for the financial software courses" },
    ],
    specs: [
      ["Founded", "2015"],
      ["Degree level", "Bachelor's"],
      ["2025 intake capacity", "100 places"],
      ["Entry", "In-person interview, 26–28 June"],
      ["Location", "Main building, 2nd floor"],
    ],
  },
];

export const statement = {
  quote:
    "At Afaq we teach less, but in depth: small classes, professors present in the workroom, and a project that is put to use right here in Isfahan.",
  cite: "Dr. Shirin Mohtasham, President of Afaq University",
};

export const researchStatement = {
  quote:
    "Our share of the country's research is small, and we want to keep it that way; but every report leaving this university should have been useful to a neighbourhood or a workshop in Isfahan.",
  cite: "Dr. Kaveh Shabani, Vice-President for Research, Afaq University",
};

export type NewsItem = {
  id: string;
  type: "News" | "Event" | "Notice";
  date: string;
  title: string;
  excerpt: string;
  href?: string;
};

export const news: NewsItem[] = [
  {
    id: "n1",
    type: "News",
    date: "21 April 2025",
    title: "Registration for the 2025 undergraduate intake is open",
    excerpt:
      "The admissions prospectus is available on the admissions portal from today; the deadline for completing document files has been extended to 31 May.",
    href: "/en/afaq-university/ghabul/",
  },
  {
    id: "n2",
    type: "Notice",
    date: "15 April 2025",
    title: "End-of-term exam schedule published",
    excerpt:
      "The timetable for second-term exams is now on the education portal; appeals against the schedule are accepted only until the end of the week.",
  },
  {
    id: "n3",
    type: "News",
    date: "1 April 2025",
    title: "The Engineering microcontroller lab has been upgraded",
    excerpt:
      "With support from the university's research budget, six new stations have been added to the Faculty of Engineering's microcontroller lab.",
    href: "/en/afaq-university/faculties/mohandesih/",
  },
  {
    id: "n4",
    type: "Event",
    date: "8 May 2025",
    title: "Open day for applicants on campus",
    excerpt:
      "From 09:00 to 14:00 the campus opens its doors to applicants and their families; dormitories, labs and the library can be visited with a student guide.",
    href: "/en/afaq-university/pardis/",
  },
  {
    id: "n5",
    type: "News",
    date: "10 March 2025",
    title: "Research partnership with the Isfahan Handicrafts Cooperative",
    excerpt:
      "The Management group signed a pricing study for local products with the provincial handicrafts cooperative; field work begins in spring.",
    href: "/en/afaq-university/pajohesh/",
  },
  {
    id: "n6",
    type: "Event",
    date: "23 February 2025",
    title: "Analog photography workshop at the Arts studios",
    excerpt:
      "A two-day workshop on developing and printing black-and-white paper for photography students; 12 places, register at the faculty office.",
    href: "/en/afaq-university/faculties/honar/",
  },
  {
    id: "n7",
    type: "Notice",
    date: "18 February 2025",
    title: "Extended hours at the Central Library during exams",
    excerpt:
      "During the exam period the library reading room welcomes students until 22:00; the lending desk closes at 16:00 as usual.",
    href: "/en/afaq-university/pardis/",
  },
];

export const newsTypes = ["All", "News", "Event", "Notice"] as const;

export const admissionSteps = [
  {
    num: "01",
    title: "Read the admissions prospectus",
    text:
      "Read the 2025 prospectus in full; each program's capacity, exam or interview rules, and approximate tuition are all in one table.",
    check: "I have downloaded the prospectus and read the rules for my chosen program.",
  },
  {
    num: "02",
    title: "Complete your document file",
    text:
      "Diploma and pre-university certificate, national ID card and two recent photos; drop your documents at the admissions office by post or in person.",
    check: "I have sent the complete documents to the admissions office.",
  },
  {
    num: "03",
    title: "Exam or interview",
    text:
      "Engineering holds its comprehensive exam on 18 June; Arts and Management interview in person on 26–28 June; Sciences admits on academic records alone.",
    check: "I have booked and sat the exam or interview.",
  },
  {
    num: "04",
    title: "Results and appeals",
    text:
      "Final results are published on the student portal on 6 July; if you wish to appeal your ranking, you have ten days to file a request.",
    check: "I have seen my result and filed an appeal (if needed).",
  },
  {
    num: "05",
    title: "Final enrolment and course selection",
    text:
      "Enrol at the education office between 11 and 22 September; each faculty's academic adviser helps you choose your first-term courses.",
    check: "I have completed final enrolment and selected my first-term courses.",
  },
];

export const admissionDates = {
  year: "2025",
  rows: [
    ["Online registration opens", "21 April", "University admissions portal"],
    ["Document submission window", "10 May – 31 May", "By post or in person — admissions office, 2nd floor"],
    ["Engineering comprehensive exam", "18 June, 08:00", "Conference hall, main building"],
    ["Arts and Management interviews", "26–28 June", "Arts studios and meeting room"],
    ["Results announced", "6 July", "Student portal"],
    ["Final enrolment", "11–22 September", "Education office and course selection"],
  ] as Array<[string, string, string]>,
};

export const ghabulNote = {
  title: "About tuition and scholarships",
  text:
    "Tuition for each program is published in the prospectus and does not change suddenly during your studies. Top performers in the exam and interviews receive a research discount from the third term onward; check the details with the admissions office.",
};

export type ResearchProject = {
  num: string;
  title: string;
  group: string;
  desc: string;
  meta: string;
};

export const research: ResearchProject[] = [
  {
    num: "01",
    title: "Low-cost treatment of agricultural wastewater",
    group: "Faculty of Engineering — Civil Engineering",
    desc:
      "A small treatment system for farms around Isfahan, built from locally available materials; a prototype has run for a year in a village east of the province.",
    meta: "Since 2023 — two professors and four students",
  },
  {
    num: "02",
    title: "Digital archive of contemporary Isfahan painting",
    group: "Faculty of Arts — Print Studio",
    desc:
      "Documentation and high-resolution scanning of more than 400 works by the city's contemporary artists; the descriptive catalogue is shown to the public at the campus gallery.",
    meta: "Since 2024 — in partnership with the City Art Institute",
  },
  {
    num: "03",
    title: "A pricing model for local products",
    group: "Faculty of Management — Business",
    desc:
      "A field study of handicraft and cooperative product pricing; the model outputs a simple two-sided guide for member cooperatives.",
    meta: "Since 2025 — with the provincial handicrafts cooperative",
  },
];

export const facilities = [
  {
    name: "Central Library",
    desc:
      "More than 24,000 Persian and Latin volumes, a 120-seat reading room and a thesis room; open until 22:00 during exams.",
    meta: "Saturday to Thursday, 08:00–16:00 — until 22:00 in exams",
  },
  {
    name: "Student dormitories",
    desc:
      "Two dormitories, one for women and one for men, with a combined capacity of 280; three-person rooms with internet and shared facilities, five minutes from campus.",
    meta: "Dormitory applications are made at final enrolment",
  },
  {
    name: "Labs and studios",
    desc:
      "Every faculty has its own workspace: the microcontroller lab and materials workshop in Engineering, the print studio and darkroom in Arts.",
    meta: "Open hours for students with a campus card",
  },
  {
    name: "Dining hall and campus café",
    desc:
      "The main dining hall with a weekly posted menu, and a small café on the south side where student groups meet.",
    meta: "Lunch — two sittings, 12:00 and 13:30",
  },
  {
    name: "Conference hall and campus gallery",
    desc:
      "A 300-seat hall for thesis defences and formal ceremonies; the campus gallery hosts the Faculty of Arts' term exhibitions.",
    meta: "Bookings through the student affairs office",
  },
];

export const gallery = [
  { src: "/img/afaq/library.webp", alt: "The reading room of Afaq University's Central Library", caption: "Central Library — the 120-seat reading room" },
  { src: "/img/afaq/lab-eng.webp", alt: "The Faculty of Engineering's microcontroller lab", caption: "Faculty of Engineering — the microcontroller lab" },
  { src: "/img/afaq/art-studio.webp", alt: "The Faculty of Arts' painting studio", caption: "Faculty of Arts — painting studio, east wing of campus" },
  { src: "/img/afaq/graduation.webp", alt: "A graduation ceremony in the conference hall", caption: "Graduation ceremony — the 300-seat conference hall" },
  { src: "/img/afaq/hero-campus.webp", alt: "A view of Afaq University's main building", caption: "Main building — the admissions office, 2nd floor" },
];

export const contact = {
  address: "Afaq University, Chehel Sotoun Street, Isfahan — Main building, admissions office, 2nd floor",
  phone: "031-32245670",
  email: "admissions@afaq.ac.ir",
  hours: "Saturday to Thursday, 8:00–15:00",
  form: {
    kinds: ["Admissions and enrolment", "Dormitory and campus", "Academic question", "Other topics"],
    faculties: ["Faculty of Engineering", "Faculty of Arts", "Faculty of Science", "Faculty of Management", "Not decided yet"],
  },
};

/* Money formatter for the EN tree (parity with the Persian tree's toman helper). */
export const tomanEn = (n: number) => n.toLocaleString("en-US") + " Toman";

export const pageMetaMap = {
  home: {
    title: "Four faculties, small research done deeply, Isfahan",
    description:
      "Afaq University, a non-profit university in Isfahan; four faculties — Engineering, Arts, Science and Management — and 2025 undergraduate admissions with a transparent checklist.",
  },
  faculties: {
    title: "Faculties",
    description: "The four faculties of Afaq University in Isfahan: Engineering, Arts, Science and Management, each with its own labs and studios.",
  },
  mohandesih: {
    title: "Faculty of Engineering",
    description: "Three programs — Computer, Electrical and Civil Engineering — with a microcontroller lab, a materials workshop and term projects.",
  },
  honar: {
    title: "Faculty of Arts",
    description: "Three programs — Graphic Design, Painting and Photography — with a hand-printmaking studio and an analog darkroom in Isfahan.",
  },
  ghabul: {
    title: "Undergraduate Admissions 2025",
    description: "The five admission steps, an interactive applicant checklist and the complete table of dates for 2025 undergraduate admissions.",
  },
  pajohesh: {
    title: "Research",
    description: "Three selected research projects at Afaq University; small research done deeply, in partnership with the city of Isfahan.",
  },
  akhbar: {
    title: "News and Events",
    description: "The archive of Afaq University's news, events and announcements, filterable by type.",
  },
  pardis: {
    title: "Campus and Facilities",
    description: "The Central Library, dormitories, labs and the photo gallery of Afaq University's campus.",
  },
  contact: {
    title: "Contact and Admissions Questions",
    description: "Contact details for the Afaq University admissions office and an admissions question form with a tracking code.",
  },
} as const;
