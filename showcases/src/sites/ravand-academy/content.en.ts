/* content.en.ts — English tree of the Ravand Academy demo.
 * Translated mirror of content.ts: all user-visible copy lives here; the EN JSX reads from this file.
 * Numbers are identical to the Persian tree, in Latin digits; prices keep the same numeric values. */

export const brand = {
  name: "Ravand Academy",
  short: "Ravand",
  tagline: "Three tracks, a transparent syllabus, real feedback",
  intro:
    "Eight-week online courses for professionals changing direction: the data track, the product track, and writing for the web.",
  email: "salam@ravand-academy.ir",
  hours: "Saturday to Wednesday, 10:00–18:00",
  capacity: 24,
};

export const nav = [
  { href: "/en/ravand-academy/", label: "Home" },
  { href: "/en/ravand-academy/courses/", label: "Courses" },
  { href: "/en/ravand-academy/ostadanha/", label: "Instructors" },
  { href: "/en/ravand-academy/ravesh/", label: "Method" },
  { href: "/en/ravand-academy/faq/", label: "FAQ" },
];

/* Server-safe price text with thousands separators — Latin digits */
export const tomanEn = (n: number) => n.toLocaleString("en-US") + " Toman";

export function priceText(n: number): string {
  return tomanEn(n);
}

/* ---------- Three tracks ---------- */

export type PathId = "dade" | "mahsul" | "neveshtan";

export const paths: Array<{
  id: PathId;
  num: string;
  label: string;
  desc: string;
}> = [
  {
    id: "dade",
    num: "Track 1",
    label: "Data",
    desc: "From a raw sales sheet to a management recommendation; for people who want to speak in numbers and be heard.",
  },
  {
    id: "mahsul",
    num: "Track 2",
    label: "Product",
    desc: "Take product decisions with user interviews, the right metrics, and clearly written specs.",
  },
  {
    id: "neveshtan",
    num: "Track 3",
    label: "Writing for the Web",
    desc: "Copy that carries the reader to the last line: edited, honest, readable.",
  },
];

/* ---------- Courses ---------- */

export type CourseStatus = "open" | "full";

export type Course = {
  id: string;
  title: string;
  path: PathId;
  pathLabel: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  status: CourseStatus;
  weeks: number;
  weeksLabel: string;
  start: string;
  price: number;
  summary: string;
  instructorId: string;
  image?: { src: string; alt: string; w: number; h: number };
  href?: string;
};

export const courses: Course[] = [
  {
    id: "dade-bazargani",
    title: "Data & Commerce",
    path: "dade",
    pathLabel: "Data",
    level: "Beginner",
    status: "open",
    weeks: 8,
    weeksLabel: "8 weeks",
    start: "7 June 2025",
    price: 12800000,
    summary:
      "Eight weeks from a raw sales sheet to a management recommendation: disciplined spreadsheets, data cleaning, and an introduction to SQL, built on real data from three businesses.",
    instructorId: "mahsa",
    image: {
      src: "/img/ravand/course-data.webp",
      alt: "The data-track session desk with printed tables and charts",
      w: 900,
      h: 514,
    },
    href: "/en/ravand-academy/courses/dade-bazargani/",
  },
  {
    id: "mahsul-metrik",
    title: "Product & Metrics",
    path: "mahsul",
    pathLabel: "Product",
    level: "Intermediate",
    status: "open",
    weeks: 8,
    weeksLabel: "8 weeks",
    start: "11 June 2025",
    price: 14500000,
    summary:
      "From user interviews to the roadmap: you learn the metrics that drive decisions, not the ones that decorate dashboards.",
    instructorId: "kaveh",
    image: {
      src: "/img/ravand/course-product.webp",
      alt: "A roadmap critique session laid out on the instructor's desk",
      w: 900,
      h: 675,
    },
    href: "/en/ravand-academy/courses/mahsul-metrik/",
  },
  {
    id: "neveshtan-baraye-web",
    title: "Writing for the Web",
    path: "neveshtan",
    pathLabel: "Writing for the Web",
    level: "Beginner",
    status: "open",
    weeks: 8,
    weeksLabel: "8 weeks",
    start: "14 June 2025",
    price: 9600000,
    summary:
      "Structure, headlines that work, and honest editing; eight weeks of writing, rewriting, and writing again.",
    instructorId: "parisa",
  },
  {
    id: "sql-dar-amal",
    title: "SQL in Practice for Reporting",
    path: "dade",
    pathLabel: "Data",
    level: "Intermediate",
    status: "open",
    weeks: 8,
    weeksLabel: "8 weeks",
    start: "18 June 2025",
    price: 11200000,
    summary:
      "Queries you will reuse every week: from SELECT all the way to pulling out repeat customers.",
    instructorId: "amir",
  },
  {
    id: "dastan-gooee-ba-dade",
    title: "Storytelling with Data",
    path: "dade",
    pathLabel: "Data",
    level: "Advanced",
    status: "open",
    weeks: 8,
    weeksLabel: "8 weeks",
    start: "25 June 2025",
    price: 13400000,
    summary:
      "Finding the narrative inside the numbers and carrying it into the leadership room; for anyone who reports every month.",
    instructorId: "mahsa",
  },
  {
    id: "strategi-mohatava",
    title: "Content Strategy for Business",
    path: "neveshtan",
    pathLabel: "Writing for the Web",
    level: "Intermediate",
    status: "full",
    weeks: 8,
    weeksLabel: "8 weeks",
    start: "7 May 2025",
    price: 12100000,
    summary:
      "From the question of what to write to a content calendar that holds up; this cohort is fully booked.",
    instructorId: "samira",
  },
  {
    id: "naqsh-rahe-mahsul",
    title: "Product Roadmapping",
    path: "mahsul",
    pathLabel: "Product",
    level: "Advanced",
    status: "full",
    weeks: 8,
    weeksLabel: "8 weeks",
    start: "10 May 2025",
    price: 15800000,
    summary:
      "Choosing, cutting, and defending priorities; roadmap critique sessions built on students' real cases.",
    instructorId: "kaveh",
  },
];

export const statusLabel: Record<CourseStatus, string> = {
  open: "Enrollment open",
  full: "Class full",
};

/* ---------- Week-by-week syllabi of the two courses with dedicated pages ---------- */

export type Week = { title: string; topics: string[]; deliverable: string };

export const syllabi: Record<string, Week[]> = {
  "dade-bazargani": [
    {
      title: "The language of data",
      topics: [
        "What is data, and what isn't",
        "Tables, rows, columns — and a good question",
        "The three questions every report must answer",
      ],
      deliverable:
        "For a shop or business you know well, write three business questions that data can answer.",
    },
    {
      title: "Disciplined spreadsheets",
      topics: [
        "A proper table in Excel; formatting as a contract",
        "SUMIFS and VLOOKUP in everyday work",
        "Common errors, and how to make sure they don't repeat",
      ],
      deliverable:
        "Summarize a store's quarterly invoices; the output is a table with five defined columns.",
    },
    {
      title: "Cleaning data",
      topics: [
        "Messy input: duplicates, blanks, Jalali dates",
        "Cleaning rules you can actually repeat",
        "Documenting your work, so next month you still understand what you did",
      ],
      deliverable:
        "Turn a messy sales file into a clean table, and write your three cleaning rules alongside it.",
    },
    {
      title: "Aggregation and summary",
      topics: [
        "Pivot tables, demystified",
        "Ratios instead of raw numbers",
        "Comparison periods: month over month, year over year",
      ],
      deliverable:
        "Build a monthly sales report with five key indicators and explain each one in a sentence.",
    },
    {
      title: "Honest visualization",
      topics: [
        "Which chart for which question",
        "Color and scale: the two places charts lie",
        "The one-page dashboard",
      ],
      deliverable:
        "Turn the week-four report into a one-page dashboard a manager can read without explanation.",
    },
    {
      title: "An introduction to SQL",
      topics: [
        "SELECT and WHERE: asking a database questions",
        "GROUP BY and counting",
        "From Excel to SQL: what transfers and what doesn't",
      ],
      deliverable:
        "Write ten queries against the sample sales database and report each answer.",
    },
    {
      title: "Joining tables",
      topics: [
        "JOIN in plain language",
        "The repeat customer, the missing customer",
        "Quality-checking query results",
      ],
      deliverable:
        "Extract the last three months' repeat customers with SQL and summarize the list in one sentence.",
    },
    {
      title: "Presenting findings",
      topics: [
        "Writing an executive summary in ten lines",
        "From finding to recommendation — and the line between them",
        "Final session: every student presents their case",
      ],
      deliverable:
        "The final case file: from raw data to a management recommendation, complete and defensible. This assignment is critiqued in the last live session.",
    },
  ],
  "mahsul-metrik": [
    {
      title: "The product manager's role",
      topics: [
        "What a product is, and who owns it",
        "The life cycle of a feature",
        "What does not belong to this role",
      ],
      deliverable:
        "For three real businesses, write what their product manager does day to day — and what they don't.",
    },
    {
      title: "Problem discovery",
      topics: [
        "User interviews: open and closed questions",
        "The request versus the problem",
        "Pulling patterns out of five conversations",
      ],
      deliverable:
        "Run five short interviews and report three recurring patterns.",
    },
    {
      title: "Metrics that matter",
      topics: [
        "Input metrics and output metrics",
        "Vanity metrics and how to spot them",
        "The ceiling and floor of every metric",
      ],
      deliverable:
        "For a product you know well, build a five-metric table and write each metric's ceiling and floor.",
    },
    {
      title: "Prioritization",
      topics: [
        "Scoring: impact, confidence, effort",
        "The art of cutting",
        "Writing the decision down, so three months later you know why",
      ],
      deliverable:
        "Build a ten-item backlog, score it, and cut two items with reasons.",
    },
    {
      title: "Writing the product spec",
      topics: [
        "The user story in three sentences",
        "Acceptance criteria: the team's contract before building",
        "Where the spec ends and design begins",
      ],
      deliverable: "Write a complete feature spec, with a user story and four acceptance criteria.",
    },
    {
      title: "Working with the build team",
      topics: [
        "The workflow from spec to release",
        "Estimation: why it's always wrong, and how to be less so",
        "The day everything slips",
      ],
      deliverable:
        "For an imaginary three-person team, write a two-week plan and flag the risk points.",
    },
    {
      title: "Measuring after release",
      topics: [
        "The first forty days: what we watch",
        "A result against expectation, and rereading the decision",
        "The post-action review",
      ],
      deliverable:
        "Write the forty-day report on a shipped feature, with a number, an outcome and one lesson.",
    },
    {
      title: "The roadmap and defending it",
      topics: [
        "The quarterly roadmap: order and reasoning",
        "Presenting to leadership: the three questions they will certainly ask",
        "Final session: defending your choices",
      ],
      deliverable:
        "Write a product's quarterly roadmap and explain every choice; this assignment is critiqued in the last live session.",
    },
  ],
};

/* ---------- Instructors ---------- */

export type Instructor = {
  id: string;
  name: string;
  role: string;
  bio: string;
  teaches: string[];
};

export const instructors: Instructor[] = [
  {
    id: "mahsa",
    name: "Mahsa Ravand",
    role: "Co-founder, instructor on the Data track",
    bio: "MSc in Statistics; seven years as an analyst across a distribution company and a payments company. She believes any chart a manager doesn't act on is decoration.",
    teaches: ["Data & Commerce", "Storytelling with Data"],
  },
  {
    id: "kaveh",
    name: "Kaveh Sharifi",
    role: "Co-founder, instructor on the Product track",
    bio: "Former product manager at two startups and a product consultant; eight years of building and cutting. He says the main job of this role is saying no, and everything else is detail.",
    teaches: ["Product & Metrics", "Product Roadmapping"],
  },
  {
    id: "parisa",
    name: "Parisa Jamali",
    role: "Web writer and editor",
    bio: "Ten years editing web content for publishers and online stores. Her class rule is simple: any sentence that opens with \"in today's world\" gets deleted.",
    teaches: ["Writing for the Web"],
  },
  {
    id: "amir",
    name: "Amir Hedayati",
    role: "Data engineer",
    bio: "Computer engineer, from the data team of a large retail chain; he translates SQL from machine language into the day-to-day language of business.",
    teaches: ["SQL in Practice for Reporting"],
  },
  {
    id: "samira",
    name: "Samira Nazemi",
    role: "Content strategist",
    bio: "Content lead at two education platforms; her work answers one question: who is this text written for, and what does the reader do after reading it.",
    teaches: ["Content Strategy for Business"],
  },
];

export function instructorById(id: string): Instructor | undefined {
  return instructors.find((i) => i.id === id);
}

/* ---------- The Ravand method ---------- */

export const method = [
  {
    num: "1",
    title: "The syllabus, before you enroll",
    text: "Every week, every assignment and the fee are on the site beforehand. There is no \"we'll tell you later\" here; if a syllabus doesn't convince you, don't enroll.",
  },
  {
    num: "2",
    title: "Learning through real assignments",
    text: "Every week ends with one assignment; no quizzes, no dry theory. Real business data, real web copy, and a final piece of work you'll actually use.",
  },
  {
    num: "3",
    title: "Individual written feedback",
    text: "The instructor marks up your own assignment, asks questions and suggests changes. Average feedback per assignment is 250 words, delivered within 72 hours at the latest.",
  },
  {
    num: "4",
    title: "The biweekly live session",
    text: "Every two weeks, ninety minutes face to face with the instructor. Your questions, your cases; the recording stays available until the course ends.",
  },
];

export const noPromise = [
  "Guaranteed jobs or income; no course can take the place of a real interview. We build skills, not market promises.",
  "A golden certificate; at the end you hold a portfolio — the thing you actually talk about in interviews.",
  "A shortcut; eight weeks is the start of the road, not its end, and in the final session we plan the rest of the way together.",
];

/* ---------- Student quotes ---------- */

export const quotes = [
  {
    text: "It was week five when the department head came over to see my sales dashboard and asked who had built it. That was the moment I knew my path had changed.",
    cite: "Sara Mohammadi, Data-track student; now an analyst at a distribution company",
  },
  {
    text: "I had never seen line-by-line instructor feedback in any other course. They didn't want me to write; they wanted me to rewrite, and that difference was everything.",
    cite: "Nima Tehrani, Writing-for-the-Web student; now a content producer at a publisher",
  },
];

/* ---------- Frequently asked questions ---------- */

export const faqs = [
  {
    q: "Do you give a certificate at the end of a course?",
    a: "No certificate; a portfolio. At the end of every course you hold a complete piece of work — a dashboard, a roadmap, or a set of texts — that you talk about in interviews. Employers look at what you've built, not the paper around it.",
  },
  {
    q: "What are the prerequisites for the courses?",
    a: "Beginner courses have no prerequisites. For intermediate courses we expect you to know the basic concepts of that track; each course's exact prerequisites are written on its own page.",
  },
  {
    q: "Are classes live or recorded?",
    a: "Both. Each week's content is recorded and released on schedule; but the heart of the course is the biweekly live session, and we take attendance there seriously.",
  },
  {
    q: "What happens if I fall behind a week?",
    a: "The live session's recording and that week's content stay available until the course ends. You can hand in the assignment a week late; just let the instructor know in advance.",
  },
  {
    q: "Can I pay the course fee in installments?",
    a: "Yes, in two installments: half at enrollment and half before week five begins. The second installment carries no extra charge.",
  },
  {
    q: "How exactly does feedback work?",
    a: "The instructor comments on your own file, from a one-line note to half a page of rewriting. Average feedback per assignment is 250 words, and it always ends with a question.",
  },
  {
    q: "How many seats does each course have?",
    a: "24 people. More than that and individual feedback fades; fewer and class discussion goes flat. The number is tested.",
  },
  {
    q: "Are the courses right for a career change?",
    a: "That's what we're designed for. Most of our students came from sales, teaching and translation; the beginner course on each of the three tracks starts from zero.",
  },
  {
    q: "Do I have to install the tools myself?",
    a: "Every tool in the course is free and browser-based, and in week one we set everything up together. For SQL we use a browser version that needs no installation.",
  },
  {
    q: "What if I'm not satisfied with a course?",
    a: "Through the end of week two, the full fee comes back, no questions asked. We don't want anyone finishing a course out of obligation.",
  },
  {
    q: "What is track advising and how do I book one?",
    a: "A twenty-minute phone conversation to choose the right track and course; it's free, and nothing is sold in it. If a course doesn't suit you, we say so. The form on the track advising page exists for exactly this.",
  },
  {
    q: "What language are the courses taught in?",
    a: "All lessons, feedback and sessions are held in Persian. Technical terms are introduced with their English equivalents so you don't get lost in international resources.",
  },
];

/* ---------- Home page ---------- */

export const hero = {
  kicker: "An online academy for professionals changing direction",
  lead:
    "Three tracks of study — data, product, and writing for the web — eight weeks each, with a syllabus that is complete on the site before you enroll. Every week you hand in one real assignment and get line-by-line feedback; every two weeks you talk with the instructor face to face.",
  meta: [
    { b: "3 tracks", t: "Data, product, writing for the web" },
    { b: "8 weeks", t: "The length of every course" },
    { b: "24 seats", t: "The capacity of every class" },
  ],
};

export const liveBand = {
  title: "The biweekly live session; the heart of every course",
  text: "Every two weeks, ninety minutes with the instructor and your fellow students. The recording stays available until the course ends, for anyone who has to miss a session.",
  points: [
    { b: "Your questions", t: "You send them before the session, and the instructor answers with real cases." },
    { b: "Assignment review", t: "Two selected assignments come to the table each session and are critiqued together." },
    { b: "Track guests", t: "Each course hosts one guest: an analyst, a product manager, or an editor." },
  ],
  image: {
    src: "/img/ravand/live-session.webp",
    alt: "The biweekly live session: instructor and students around one table",
    w: 900,
    h: 675,
  },
  caption: "Data-track live session, Spring 2025",
};

export const featureCourseId = "mahsul-metrik";

export const contact = {
  lead:
    "If you're torn between the three tracks, talk with us for twenty minutes. Nothing is sold in that conversation; if a course doesn't suit you, we say so.",
  afterNote:
    "The advising call is free and by phone. In the form, write only as much as we need to see where you are on the road; it doesn't have to be long.",
  tracks: ["Data track", "Product track", "Writing for the Web track", "Not sure yet"],
};

export const pageMetaMap = {
  home: {
    title: "Three tracks, a transparent syllabus, real feedback",
    description:
      "Ravand Academy's eight-week online courses across three tracks — data, product and writing for the web; a full syllabus up front, weekly assignments with individual feedback, and a biweekly live session.",
  },
  courses: {
    title: "Courses",
    description:
      "All Ravand Academy courses across three tracks; the level, start date, fee and enrollment status of every course at a glance.",
  },
  dade: {
    title: "The Data & Commerce course",
    description:
      "Eight weeks from a raw sales sheet to a management recommendation; disciplined spreadsheets, data cleaning and an introduction to SQL, with individual feedback.",
  },
  mahsul: {
    title: "The Product & Metrics course",
    description:
      "From user interviews to the roadmap: metrics that drive decisions, with a week-by-week syllabus and reviewed assignments.",
  },
  ostadanha: {
    title: "Instructors",
    description: "Ravand Academy's five instructors, each drawn from the very work they teach.",
  },
  ravesh: {
    title: "Our method",
    description:
      "The four steps of the Ravand method: a transparent syllabus, real assignments, individual written feedback and a biweekly live session.",
  },
  faq: {
    title: "Frequently asked questions",
    description:
      "Straight answers to common questions about the courses, fees, installments, feedback and refunds.",
  },
  contact: {
    title: "Track advising",
    description: "A free twenty-minute phone conversation to choose the right track and course at Ravand Academy.",
  },
} as const;
