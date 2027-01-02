/* content.en.ts — all Taskban copy and data (English edition).
 * Content lives only here; JSX reads text from this file.
 * Prices keep the exact Persian numeric values; money renders as "X,XXX,XXX Toman". */

export const brand = {
  name: "Taskban",
  domain: "taskban.ir",
  tagline: "Team task management in Persian, live in 4 minutes",
  email: "hello@taskban.ir",
  phone: "021-91002284",
  hours: "Saturday to Thursday, 9 AM to 6 PM",
  address: "4th floor, No. 2188, Valiasr St. (above Parkway Junction), Tehran",
};

export const nav = [
  { href: "/en/taskban/", label: "Home" },
  { href: "/en/taskban/features/", label: "Features" },
  { href: "/en/taskban/pricing/", label: "Pricing" },
  { href: "/en/taskban/rahnama/", label: "Guide" },
  { href: "/en/taskban/moshtarian/", label: "Customers" },
  { href: "/en/taskban/blog/", label: "Blog" },
];

export const hero = {
  title: ["See your team's work in one place,", "in Persian, without the complexity."],
  lead:
    "Taskban is team task management for groups of 5 to 50: list, board and reporting on one screen — priced in tomans, with an Iranian payment gateway.",
  ctas: [
    { href: "/en/taskban/sabtenam/", label: "Create your workspace" },
    { href: "/en/taskban/pricing/", label: "See pricing" },
  ],
  meta: ["Up and running in 4 minutes", "Priced in tomans, Iranian gateway", "No forced redesigns"],
};

/* ---------- CSS-built product mocks (demo data) ---------- */

export const mockList = {
  project: "Website redesign",
  chips: ["All", "This week", "Urgent"],
  groups: [
    {
      label: "This week",
      rows: [
        { title: "Draft the homepage copy", who: "M", due: "Tue", tag: "Content", hot: false, done: false },
        { title: "Review the pricing page design", who: "S", due: "Wed", tag: "Design", hot: true, done: false },
        { title: "Fix the contact form bug", who: "K", due: "Thu", tag: "Engineering", hot: false, done: false },
      ],
    },
    {
      label: "Next week",
      rows: [
        { title: "Prep the beta build", who: "M", due: "Dec 14", tag: "Product", hot: false, done: false },
        { title: "Sync with the support team", who: "N", due: "Dec 15", tag: "Alignment", hot: false, done: true },
      ],
    },
  ],
};

export const mockKanban = {
  cols: [
    {
      name: "To do",
      count: 3,
      cards: [
        { title: "Translating the guide pages", tag: "Content", who: "M", due: "Dec 16" },
        { title: "Choose a hosting provider", tag: "Infrastructure", who: "K", due: "Dec 17" },
        { title: "Review accessible color pairs", tag: "Design", who: "S", due: "Dec 18" },
      ],
    },
    {
      name: "In progress",
      count: 2,
      cards: [
        { title: "Build the pricing page", tag: "Engineering", who: "K", due: "Tue" },
        { title: "Write the signup form copy", tag: "Content", who: "M", due: "Wed" },
      ],
    },
    {
      name: "Done",
      count: 4,
      cards: [
        { title: "Site structure map", tag: "Product", who: "S", due: "Last week" },
        { title: "First sync with the sales team", tag: "Alignment", who: "N", due: "Last week" },
      ],
    },
  ],
};

export const mockReport = {
  headline: "The last two weeks",
  stat: "18 of 24 tasks completed",
  days: ["S", "M", "T", "W", "T", "F", "S"],
  bars: [
    { done: 4, rest: 1 },
    { done: 3, rest: 2 },
    { done: 5, rest: 0 },
    { done: 2, rest: 1 },
    { done: 4, rest: 0 },
    { done: 0, rest: 0 },
    { done: 0, rest: 0 },
  ],
  members: [
    { name: "Maryam", pct: 86 },
    { name: "Kaveh", pct: 72 },
    { name: "Sahar", pct: 64 },
    { name: "Nima", pct: 41 },
  ],
};

/* ---------- home: capabilities with mini mocks ---------- */

export const capabilities = [
  {
    icon: "list",
    title: "Tasks with full context",
    text: "Every task carries a due date, a checklist, attachments and comments — all on the same row, no extra windows to open.",
    points: ["Due dates and reminders", "Checklists inside the task", "A focus mode for your workday"],
  },
  {
    icon: "kanban",
    title: "Sections and filters",
    text: "Break projects into small sections and filter down to just your own work; the board view is there when work flows.",
    points: ["List and board views", "Filter by label or owner", "Drag cards between sections"],
  },
  {
    icon: "chart",
    title: "Progress reports",
    text: "One clear weekly view of what's done and what's left — enough for your Monday meeting, with no hand-built decks.",
    points: ["Automatic weekly digest", "Each teammate's share", "PDF export for the meeting"],
  },
];

export const quickSteps = [
  { num: "01", title: "Create your workspace", text: "Pick a team name and an address — that's all there is to it." },
  { num: "02", title: "Invite your teammates", text: "By email or a single invite link; guests can look around without an account." },
  { num: "03", title: "Create your first project", text: "Add a few sections and put this week's work in." },
  { num: "04", title: "See the report", text: "From the next Monday on, the weekly digest is ready automatically." },
];

export const includedAll = [
  "Two-factor login for every member",
  "An activity trail for every change",
  "Per-project guest access",
  "A no-install web app that runs in any browser",
];

export const priceTeaser = {
  title: "Transparent pricing, in tomans",
  text: "The Base plan is 290,000 Toman a month with no setup fee. Pay annually and two months are on us.",
  link: { href: "/en/taskban/pricing/", label: "See the full price table" },
};

export const ctaBand = {
  title: "Set up your team's workspace today",
  text: "Four minutes from now, your first tasks are on the board.",
  primary: { href: "/en/taskban/sabtenam/", label: "Start the demo" },
  secondary: { href: "/en/taskban/rahnama/", label: "Quick-start guide" },
};

/* ---------- features ---------- */

export const featureTabs = [
  {
    id: "board",
    label: "Board & tasks",
    head: "A board that keeps pace with your team",
    lead: "See work as a list or a board; both views read from one source of truth and stay in sync instantly.",
    items: [
      { title: "List and board views", text: "One toggle switches between the two, and you decide how the sections are ordered." },
      { title: "Due dates and reminders", text: "Overdue tasks float to the top of the list and get a nudge the same morning." },
      { title: "Checklists inside tasks", text: "Split multi-step work into steps and watch progress fill in right on the card." },
      { title: "Labels and priority", text: "Build your own color-coded labels; urgent work stands out with the orange dot." },
    ],
  },
  {
    id: "team",
    label: "Team collaboration",
    head: "The conversation lives with the work, not in a chat app",
    lead: "Each task keeps its own discussion, so even two weeks later everyone knows why a decision was made.",
    items: [
      { title: "Comments and mentions", text: "Mention a teammate by name; only they get the notification." },
      { title: "File attachments", text: "Pin designs, drafts and spreadsheets to the task; everything stays versioned." },
      { title: "Notifications that respect focus", text: "You get one daily digest, not a ping for every tiny edit." },
      { title: "Guest invites", text: "Bring a client or freelancer into a single project; the rest stays invisible to them." },
    ],
  },
  {
    id: "control",
    label: "Reporting & control",
    head: "Just enough oversight — nothing more",
    lead: "Reports are generated from the same task data, so there is nothing for you to fill in.",
    items: [
      { title: "Weekly digest", text: "Every Monday, a progress report for each project is ready — with PDF export." },
      { title: "Role-based permissions", text: "Admin, member and guest; each role sees exactly what it should." },
      { title: "Two-factor login", text: "Via SMS or an authenticator app; available on every plan." },
      { title: "Activity history", text: "Every change is logged with a timestamp and the name of who made it." },
    ],
  },
];

/* ---------- pricing ---------- */

export type Plan = {
  id: string;
  name: string;
  monthly: number;
  pitch: string;
  features: string[];
  note: string;
};

export const plans: Plan[] = [
  {
    id: "paei",
    name: "Base",
    monthly: 290000,
    pitch: "For newly formed teams of up to 5",
    features: ["Up to 5 users", "3 active projects", "2 GB of attachment storage", "List and board views", "Two-factor login"],
    note: "No bank card needed to start",
  },
  {
    id: "tim",
    name: "Team",
    monthly: 690000,
    pitch: "For growing teams of 5 to 25",
    features: ["Up to 25 users", "20 active projects", "20 GB of attachment storage", "Weekly reports with PDF export", "5 custom fields", "Chat support"],
    note: "Instant activation, no setup fee",
  },
  {
    id: "sazman",
    name: "Organization",
    monthly: 1490000,
    pitch: "For organizations beyond 25 people",
    features: ["Unlimited users", "Unlimited projects", "100 GB of attachment storage", "Unlimited custom fields", "Advanced role permissions", "Dedicated customer success manager"],
    note: "Enterprise contract and official invoice",
  },
];

export const compare: Array<{ field: string; values: [string, string, string] }> = [
  { field: "Users", values: ["Up to 5", "Up to 25", "Unlimited"] },
  { field: "Active projects", values: ["3", "20", "Unlimited"] },
  { field: "Attachment storage", values: ["2 GB", "20 GB", "100 GB"] },
  { field: "Board view", values: ["yes", "yes", "yes"] },
  { field: "Weekly report & PDF", values: ["no", "yes", "yes"] },
  { field: "Custom fields", values: ["no", "5 fields", "Unlimited"] },
  { field: "Role permissions", values: ["no", "yes", "yes"] },
  { field: "Two-factor login", values: ["yes", "yes", "yes"] },
  { field: "Support", values: ["Email", "Email + chat", "Dedicated"] },
  { field: "Activity history", values: ["30 days", "1 year", "Unlimited"] },
];

export const billingCopy = {
  monthly: "Monthly",
  annual: "Annual",
  annualNote: "Two months free",
  perMonth: "/ month",
  perYear: "/ year",
};

export const pricingFaqs = [
  {
    id: "f1",
    title: "How does payment work?",
    content:
      "Through an Iranian bank gateway, in tomans. We issue official invoices, and for the Organization plan we can sign a separate contract.",
  },
  {
    id: "f2",
    title: "What if I want to change plans mid-year?",
    content:
      "The price difference is prorated by day; your remaining credit carries over to the new plan, so nothing goes to waste.",
  },
  {
    id: "f3",
    title: "How big is the annual discount, exactly?",
    content:
      "With annual billing, two months cost nothing — you pay for 10 months instead of 12. The exact savings is written on each plan card.",
  },
  {
    id: "f4",
    title: "Do guests count toward the user quota?",
    content: "No. Guests invited to a specific project do not take up any of your plan's user seats.",
  },
  {
    id: "f5",
    title: "Can we export our data?",
    content:
      "Yes. On every plan you can download your tasks and attachments as an archive. Your data belongs to you.",
  },
  {
    id: "f6",
    title: "What do you mean by “no forced redesigns”?",
    content:
      "Some tools rebuild their interface every few months and make the whole team relearn the product. We ship major changes with advance notice and keep the previous version available while you transition.",
  },
];

/* ---------- rahnama: quick start + short docs ---------- */

export const guideSteps = [
  {
    num: "01",
    title: "Create your workspace",
    text: "On the sign-up page, choose a team name and a Latin-character username. Your workspace address ends up looking like taskban.ir/team-name.",
    hint: "You can change the username later — old links will redirect to the new address.",
  },
  {
    num: "02",
    title: "Invite your teammates",
    text: "Enter their emails or drop the invite link in your team chat. Everyone gets a role: admin, member or guest.",
    hint: "Guests only see the projects you explicitly share with them.",
  },
  {
    num: "03",
    title: "Create your first project",
    text: "Name the project clearly and give it two to four sections — for example To do, In progress and Done.",
    hint: "The default sections can be renamed or removed.",
  },
  {
    num: "04",
    title: "Add your tasks",
    text: "Give every task an owner and a due date. From next week on, the weekly digest builds itself.",
    hint: "You can import tasks from your previous tool too — the CSV importer lives in the project settings.",
  },
];

export const docs = [
  {
    icon: "list",
    title: "Tasks and priorities",
    text: "Every task has one owner, one due date and at most one priority label. No task goes unowned — if no owner is set, it lands in the project manager's queue.",
  },
  {
    icon: "filter",
    title: "Sections and filters",
    text: "Sections are the stages of your work. Combine filters (owner + label) to build a personal view and save it in the sidebar.",
  },
  {
    icon: "chart",
    title: "Reports",
    text: "The weekly report shows three things: what's completed, what's left, and each member's share. A PDF export is ready for the weekly meeting.",
  },
  {
    icon: "shield",
    title: "Permissions and security",
    text: "There are three roles: admin, member and guest. Two-factor login is available on every plan, and the activity trail records every change.",
  },
];

/* ---------- sabtenam: demo signup flow ---------- */

export const signupCopy = {
  head: "Create your workspace",
  lead: "Three steps to a preview of your team's space. This is a demo flow — no real account is created.",
  steps: ["Team name", "Username", "Pick a plan"],
  fields: {
    team: "Team name",
    teamPh: "e.g. Cheragh Studio",
    teamHint: "This name appears across the workspace and in reports.",
    username: "Username (Latin letters)",
    usernameHint: "Your workspace address is built from this name.",
    plan: "Preferred plan",
  },
  errors: {
    team: "Please enter a team name — at least two characters.",
    usernameEmpty: "A username is required.",
    usernameShort: "The username needs at least 3 characters.",
    usernameBad: "Use only lowercase letters, numbers and hyphens, starting with a letter or number.",
  },
  next: "Continue",
  back: "Back",
  finish: "Create workspace",
  demoNote: "This is a demo flow: no account is created and nothing is sent anywhere.",
  done: {
    title: "Your workspace is ready",
    text: "In the real product, this is where you'd land on your team's board and invite your teammates.",
    codeLabel: "Demo reference code",
    restart: "Start over",
  },
};

/* ---------- moshtarian: 3 customer stories ---------- */

export type Story = {
  team: string;
  field: string;
  size: string;
  plan: string;
  quote: string;
  person: string;
  role: string;
  usage: string;
};

export const stories: Story[] = [
  {
    team: "Rang-o-Vang Studio",
    field: "Graphic design & visual identity, Isfahan",
    size: "6 people",
    plan: "Team plan",
    quote:
      "Work used to be scattered across three Telegram groups and one Excel file. Now every order is a project, and the client sees it as a guest — nobody asks “where are we on this?” anymore.",
    person: "Hanieh Taban",
    role: "Studio director",
    usage: "They run sections like “Orders in progress” and “Delivered”, and send clients the PDF export of the weekly report.",
  },
  {
    team: "Sarv Furniture Workshop",
    field: "Custom furniture making, Tabriz",
    size: "12 people",
    plan: "Team plan",
    quote:
      "Every furniture order goes through seven or eight stages, from blueprint to steam-bending and paint. Taskban's board became our workshop wall — except now everyone can see it from home too.",
    person: "Babak Sarrafi",
    role: "Workshop owner",
    usage: "They separate tasks with production-stage labels and keep each stage's due date aligned with the workshop schedule.",
  },
  {
    team: "Darsa Dental Clinic",
    field: "Dental clinic, Shiraz",
    size: "9 people",
    plan: "Base plan",
    quote:
      "The clinic's admin work — lab follow-ups, supply orders, license renewals — used to lean on a wall of sticky notes. Now every note is a task with a due date, and the reminder shows up in the morning.",
    person: "Dr. Leila Mohtasham",
    role: "Clinic director",
    usage: "The Base plan with three active projects covers everything; the weekly report is shared in the Sunday morning huddle.",
  },
];

/* ---------- blog: 3 notes ---------- */

export const posts = [
  {
    date: "December 12, 2025",
    minutes: "4 min",
    title: "Fewer sections, faster progress",
    excerpt:
      "A board with eleven columns usually means nobody knows where anything is. Teams that start with three sections and add one only when it's truly needed beat any best-practice guide out there.",
  },
  {
    date: "December 5, 2025",
    minutes: "3 min",
    title: "Why a weekly report can replace your status meeting",
    excerpt:
      "A meeting held just to read numbers out loud burns the team's time. When the weekly digest is shared in advance, the meeting can be about decisions instead of digits.",
  },
  {
    date: "November 28, 2025",
    minutes: "5 min",
    title: "Unowned work never gets done",
    excerpt:
      "The most common reason work stalls in small teams is that nobody owns it. How to apply the simple rule — every task has one owner — from day one.",
  },
];

/* ---------- contact ---------- */

export const contactCopy = {
  head: "Talk to the Taskban team",
  lead: "For pre-sales questions, support or partnerships, leave us a message — we usually reply within one business day.",
  topics: ["Pre-sales & demo", "Technical support", "Partnerships & press", "Other"],
  formNote: "This form is a demo — no real message is sent.",
};

/* ---------- metadata ---------- */

export const pageMetaMap = {
  home: {
    title: "Taskban — team task management in Persian, live in 4 minutes",
    description:
      "Taskban is team task management for groups of 5 to 50: list, board and reporting on one screen, priced in tomans.",
  },
  features: {
    title: "Features — Taskban",
    description: "The task board, team collaboration and reports — Taskban's three feature groups, each with a live product mock.",
  },
  pricing: {
    title: "Pricing — Taskban",
    description: "Three plans in tomans with monthly or annual billing; a full comparison table and answers to common questions.",
  },
  rahnama: {
    title: "Guide — Taskban",
    description: "A four-step quick start and short docs on tasks, sections, reports and permissions.",
  },
  sabtenam: {
    title: "Sign up — Taskban",
    description: "Three steps to a preview of your team's workspace; Taskban's demo sign-up flow.",
  },
  moshtarian: {
    title: "Customers — Taskban",
    description: "How three small Iranian teams run their day-to-day work with Taskban.",
  },
  blog: {
    title: "Blog — Taskban",
    description: "Short notes on team task management, simpler meetings and boards that stay uncluttered.",
  },
  contact: {
    title: "Contact — Taskban",
    description: "Contact form and ways to reach the Taskban team; we usually reply within one business day.",
  },
} as const;

/* Latin currency formatter — the English counterpart of the Persian toman(). */
export const tomanEn = (n: number) => n.toLocaleString("en-US") + " Toman";
