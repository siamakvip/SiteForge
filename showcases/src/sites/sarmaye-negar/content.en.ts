/* content.en.ts — English tree of the "Sarmaye-negar" demo.
 * All copy and data live here; the EN JSX reads from this file.
 * Tone: heavy, analytical, honest about risk; every return figure carries a risk reminder.
 * Numbers are identical to the Persian tree, in Latin digits and Gregorian quarters. */

export const brand = {
  name: "Sarmaye-negar",
  tagline: "An independent investment advisor for households — fee-only, we sell no products",
  since: 2015,
  reportName: "Number & Interpretation",
  toolName: "The Calm Calculator",
};

export const nav = [
  { href: "/en/sarmaye-negar/", label: "Home" },
  { href: "/en/sarmaye-negar/khadamat/", label: "Services" },
  { href: "/en/sarmaye-negar/didgahha/", label: "Perspectives" },
  { href: "/en/sarmaye-negar/mohasebe/", label: "Calculator" },
  { href: "/en/sarmaye-negar/about/", label: "About" },
];

export const cta = { href: "/en/sarmaye-negar/contact/", label: "Request a session" };

export const hero = {
  kicker: "For households and retail investors — since 2015",
  title: ["Investment advice", "with nothing to sell."],
  lead:
    "Sarmaye-negar is a six-person financial advisory team whose income comes only from fees — not from selling funds, insurance or any other product. We write financial plans, review portfolios, and publish the quarterly “Number & Interpretation” report with an open methodology.",
  meta: ["A 6-person team", "Hourly and per-project fees", "The quarterly “Number & Interpretation” report"],
  chart: {
    title: "Ten years of a hypothetical capital",
    legend: ["Cumulative nominal return", "Real return after inflation"],
    caption: "A conceptual schematic built on hypothetical rates: 25% nominal and 32% inflation per year.",
    note: "The chart is educational; it is not a forecast or a promise of returns.",
  },
};

/* Risk reminder — the base text repeated on every page. */
export const risk = {
  title: "A reminder about risk",
  text:
    "No number on this site is a promise of returns. Investing carries the risk of losing value; past returns neither repeat nor guarantee the future. Before any decision, weigh your own time horizon and your capacity to absorb a loss of capital.",
};

/* ---------- Services ---------- */

export type Service = {
  num: string;
  slug: string;
  title: string;
  text: string;
  deliverable: string;
  do: string[];
  dont: string[];
};

export const services: Service[] = [
  {
    num: "01",
    slug: "barnameh-khanavar",
    title: "Household financial planning",
    text:
      "A balance sheet of assets and debts, a monthly cash-flow statement, an emergency fund and goal horizons — all in one written document that can be revisited every year.",
    deliverable: "A financial plan document, 15 to 25 pages, over two working sessions",
    do: [
      "Prepare the household balance sheet and cash-flow analysis",
      "Size the emergency fund from fixed expenses, not guesswork",
      "Map the goal horizons: housing, children's education, retirement",
      "Review the plan annually and refresh the scenarios",
    ],
    dont: [
      "Sell insurance or investment funds during sessions",
      "Promise a return for any asset whatsoever",
      "Manage accounts or trade on your behalf",
    ],
  },
  {
    num: "02",
    slug: "baznegari-sab",
    title: "Portfolio & asset review",
    text:
      "An independent second opinion for a portfolio built elsewhere: concentration analysis, correlation between assets and the depth of historical drawdowns, all in one written report.",
    deliverable: "A portfolio review report with a methodology appendix, within two weeks",
    do: [
      "Measure single-asset concentration and unsystematic risk",
      "Estimate the portfolio's probable drawdown under stress scenarios",
      "Compare the true cost of current holdings with comparable options",
      "Hold a question-and-answer session after the report is delivered",
    ],
    dont: [
      "Recommend buying or selling specific stocks — we issue no signals",
      "Manage portfolios for a percentage of assets",
      "Benchmark against anyone who claims guaranteed profit",
    ],
  },
  {
    num: "03",
    slug: "bazneshastegi",
    title: "Retirement planning",
    text:
      "We calculate the future need from real living costs, not from multiplying one number by ten. Rate scenarios, a year-by-year table and transparent limits on every assumption.",
    deliverable: "A scenario table and a post-work income plan",
    do: [
      "Estimate retirement living costs, separating mandatory from discretionary spending",
      "Compute three rate scenarios: cautious, central and aggressive",
      "Set a sustainable withdrawal rate from assets in each scenario",
      "Place existing insurance policies within the income plan",
    ],
    dont: [
      "Guarantee a future income or the return of any scenario",
      "Sell investment insurance or annuity contracts",
      "Give formal tax advice — for that we refer you to a chartered accountant",
    ],
  },
  {
    num: "04",
    slug: "amoozesh",
    title: "Workshops & question-and-answer sessions",
    text:
      "Small workshops for family groups and companies: the fundamentals of risk, inflation and costs; practiced on the participants' own numbers, never with motivational slides.",
    deliverable: "Two or three 90-minute sessions, in person or online",
    do: [
      "Teach the concepts: real return, volatility, concentration, hidden costs",
      "Practice the arithmetic on the participants' own figures",
      "Hand out a calculation worksheet after every session",
      "Answer the questions left open in writing",
    ],
    dont: [
      "Run a signal group or a stock-tipping channel",
      "Sell a course promising profit or a “market secret”",
      "Introduce a financial product inside educational content",
    ],
  },
];

export const feeModel = {
  title: "The fee model",
  lines: [
    "The first session lasts one hour and is free of charge, with no commitment.",
    "After that, an hourly fee or a fixed project contract — written and predictable before any work begins.",
    "We take no commissions, kickbacks or revenue-sharing from funds, brokerages or insurance companies.",
    "When a job needs an outside specialist — an accountant, a lawyer, a regulator — we refer you and accept no referral fee.",
  ],
};

/* ---------- The “Number & Interpretation” report ---------- */

export type Report = {
  no: string;
  slug?: string;
  title: string;
  topic: string;
  quarter: string;
  minutes: string;
  lead: string;
};

export const reportTopics = [
  "All topics",
  "Inflation & real returns",
  "Risk & portfolio concentration",
  "Household financial planning",
  "Costs & investor behavior",
] as const;

export const reports: Report[] = [
  {
    no: "14",
    slug: "tahlil-no-14",
    title: "Real return: the number that survives inflation",
    topic: "Inflation & real returns",
    quarter: "Summer 2025",
    minutes: "9 min read",
    lead:
      "A deposit whose nominal figure keeps spinning while its real value quietly melts; a five-year calculation with hypothetical rates and the shortcomings no bank mentions in its advertising.",
  },
  {
    no: "13",
    slug: "tahlil-no-13",
    title: "Concentration: the risk that feels like calm",
    topic: "Risk & portfolio concentration",
    quarter: "Spring 2025",
    minutes: "8 min read",
    lead:
      "A portfolio made of a single asset says nothing for years; then one day it speaks, and its words are expensive. Two hypothetical portfolios compared over six years.",
  },
  {
    no: "12",
    title: "How big should the emergency fund be",
    topic: "Household financial planning",
    quarter: "Winter 2024",
    minutes: "6 min read",
    lead: "The “three to six months” rule should be read from fixed expenses, not from total spending; a calculation for two-income households.",
  },
  {
    no: "11",
    title: "Missing the market is better than losing the capital",
    topic: "Risk & portfolio concentration",
    quarter: "Autumn 2024",
    minutes: "7 min read",
    lead: "A drawdown is not the same as a round trip: a fifty-percent loss needs a one-hundred-percent return to recover — the geometry of loss is unforgiving.",
  },
  {
    no: "10",
    title: "The 50/30/20 rule is not built for our households",
    topic: "Household financial planning",
    quarter: "Summer 2024",
    minutes: "6 min read",
    lead: "Sensible budgeting does not start from a Tehran rent basket; a localized version of the rule with three different weights.",
  },
  {
    no: "09",
    title: "Behavior, before returns",
    topic: "Costs & investor behavior",
    quarter: "Spring 2024",
    minutes: "8 min read",
    lead: "The gap between the portfolio's return and the investor's return is usually negative; three common behavioral mistakes and the size of each.",
  },
  {
    no: "08",
    title: "How the hidden fees of funds eat the profit",
    topic: "Costs & investor behavior",
    quarter: "Winter 2023",
    minutes: "7 min read",
    lead: "Management fees, transaction costs, entry and exit charges; together they are not a small number over a ten-year horizon.",
  },
  {
    no: "07",
    title: "Compound interest and the cost of waiting",
    topic: "Inflation & real returns",
    quarter: "Autumn 2023",
    minutes: "5 min read",
    lead: "Compounding only works when the real rate is positive; otherwise patience has a price of its own.",
  },
];

export const archiveNote =
  "The full text of older issues will be republished as the site is rebuilt; until then, the methodology appendix of each issue is available on request in a session.";

/* ---------- Three-part analyses ---------- */

export type Article = {
  report: Report;
  title: string;
  lead: string;
  one: { heading: string; paras: string[] };
  table: { head: string[]; rows: string[][]; note: string };
  chart: { title: string; legend: string[]; a: number[]; b: number[]; caption: string };
  two: { heading: string; paras: string[] };
  three: { heading: string; paras: string[] };
};

export const article14: Article = {
  report: reports[0],
  title: "Real return: the number that survives inflation",
  lead:
    "In sessions we meet this sentence more often than any other number: “My deposit pays interest, so I'm ahead.” This issue does exactly one thing: it puts that sentence to a five-year table. The rates are hypothetical, but the method is the one we have laid out in the appendix.",
  one: {
    heading: "1 — The number",
    paras: [
      "Take a simple assumption: a one-year bank deposit at an average nominal rate of 28 percent and an average annual inflation of 34 percent, five years in a row. The table below scores that deposit year by year. The real return follows the standard relation of (1 + nominal rate) divided by (1 + inflation), minus one.",
      "The table's output is emotionless, but its verdict is not: in every one of the five years the real return is negative, and total real capital at the end of the period is about 22 percent smaller than at the start — while the nominal figure of the account has grown by 233 percent.",
      "The second point the table makes is the persistence of the loss. The real decline in this scenario is not violent; roughly four to six percent a year. That softness is precisely what destroys attention: a few percentage points a year never show up on the account statement, yet they accumulate irreversibly in purchasing power five years later.",
    ],
  },
  table: {
    head: ["Year", "Nominal rate", "Inflation", "Real return"],
    rows: [
      ["1", "28.0%", "35.0%", "−5.2%"],
      ["2", "30.0%", "38.0%", "−5.8%"],
      ["3", "25.0%", "32.0%", "−5.3%"],
      ["4", "27.0%", "33.0%", "−4.5%"],
      ["5", "26.0%", "31.0%", "−3.8%"],
    ],
    note:
      "Over the full period: 233% nominal growth against a 22% decline in real value. All rates are hypothetical, chosen to demonstrate the method of calculation.",
  },
  chart: {
    title: "Index of the hypothetical deposit's value, start of period = 100",
    legend: ["Nominal, cumulative", "Real, cumulative"],
    a: [100, 133, 173, 216, 274, 333],
    b: [100, 94.8, 89.3, 84.6, 80.8, 77.7],
    caption: "The nominal index climbs, the real index slowly sinks; the gap between the two lines is inflation itself.",
  },
  two: {
    heading: "2 — The interpretation",
    paras: [
      "Our minds work with the nominal number, not the real one. The bank statement states a figure that has nothing to do with prices; the price of bread, rent and tuition state another. When these two lines never meet, a feeling of “being ahead” is manufactured — even while the table says we are behind.",
      "The second interpretation concerns tax. Deposit interest is taxable and inflation is taxed by nothing; so in practice the gap between nominal and real is worse than in our table. Wherever an advertisement quotes an interest rate without mentioning inflation, read the number as half of what it claims.",
      "The third interpretation is about horizon. Part of the real loss is the cost of liquidity: money that must stay ready for emergencies has no business chasing high returns. That slice of assets should be judged by the standard of access, not the standard of profit — and that is a deliberate decision, not a failure of the plan.",
    ],
  },
  three: {
    heading: "3 — Takeaways for action",
    paras: [
      "Three small rules fall out of this issue. One: in family conversations, always quote returns as “real” — with the phrase “after inflation and tax.” Two: for every slice of assets, set the time horizon before choosing the asset; it is the horizon that picks the asset, not the other way around.",
      "Three: once a year, compare today's purchasing power with three years ago, not with the account balance. The comparison takes roughly twenty minutes and gives the truest picture of a household's real position — the same exercise we run in our clients' annual financial plans.",
      "This wrap-up is general guidance, not an order for your portfolio. Asset allocation depends on each household's income, debts and horizon; if you have no financial plan, start from the free first session.",
    ],
  },
};

export const article13: Article = {
  report: reports[1],
  title: "Concentration: the risk that feels like calm",
  lead:
    "As long as its asset is rising, a concentrated portfolio gives its owner the feeling of deeply understanding the market. This issue puts that same portfolio next to a hypothetical diversified one over six years, and shows how close the final results land — and how far apart the roads are.",
  one: {
    heading: "1 — The number",
    paras: [
      "We build two hypothetical portfolios. The first: seventy percent in one single asset and the rest in cash. The second: the same capital in five equally weighted parts across different asset classes. The annual returns of both are in the table below; the numbers are hypothetical, but their rhythm is not borrowed from the historical behavior of any real concentrated asset — it is an exercise on invented figures.",
      "After six years, the return gap between the two portfolios is less than two percent: about 29 percent for the concentrated portfolio against 27 percent for the diversified one. But the two roads look nothing alike: the concentrated portfolio's worst year is a 17 percent fall, while the diversified portfolio's worst year is a 5 percent fall.",
      "The difference in the road has a practical consequence: in year four, the owner of the concentrated portfolio faces a deep negative with a fifth of their assets gone. Most wrong decisions — exiting the market entirely at the bottom — are born in such years, not in the good ones.",
    ],
  },
  table: {
    head: ["Year", "Concentrated portfolio", "Diversified portfolio"],
    rows: [
      ["1", "14%", "9%"],
      ["2", "−9%", "−3%"],
      ["3", "22%", "11%"],
      ["4", "−17%", "−5%"],
      ["5", "31%", "12%"],
      ["6", "−6%", "2%"],
    ],
    note:
      "Cumulative return after six years: concentrated 29%, diversified 27%. Worst year: −17% against −5%. All rates are hypothetical.",
  },
  chart: {
    title: "Index of value for two hypothetical portfolios, start of period = 100",
    legend: ["Concentrated portfolio", "Diversified portfolio"],
    a: [100, 114, 103.7, 126.6, 105.1, 137.6, 129.4],
    b: [100, 109, 105.7, 117.4, 111.5, 124.9, 127.4],
    caption: "The concentrated line is taller and steeper; the diversified line is shorter and calmer. Their endpoints are nearly one point.",
  },
  two: {
    heading: "2 — The interpretation",
    paras: [
      "Concentration buys one extra risk that no extra return pays for: the specific risk of that single asset. News about one company, one industry or one region is part of a concentrated portfolio's volatility that diversification would remove at zero cost — the market's only free lunch.",
      "The second interpretation is the geometry of loss. Recovering a 17 percent fall takes a 20 percent gain; recovering a 5 percent fall takes just over 5 percent. A high-volatility portfolio must spend more of its good years repairing the bad ones; that is what separates two portfolios with the same paper return over a long horizon.",
      "The third interpretation is behavioral: the calm of the concentrated portfolio is false, because it comes from not seeing the volatility, not from its absence. The diversified portfolio says less; but what it says is small and bearable — and bad decisions are usually the children of loud words.",
    ],
  },
  three: {
    heading: "3 — Takeaways for action",
    paras: [
      "Two questions replace any statement of “I believe in this asset”: if half of this asset vanished today, what would happen to the household's life plan? And in this asset's worst historical year, what part of the plan would be postponed? If the answers are heavy, the single asset's share is too large.",
      "The simple cap we set in our clients' household plans: no single asset above twenty percent of the investment portfolio — except the home you live in, which is a consumption asset, not an investment. That cap follows your own income and horizon; there is no fixed magic number.",
      "A portfolio review is a yearly job, not a twice-yearly one. If your portfolio was built elsewhere and you want an independent second opinion, the portfolio review service exists precisely for that.",
    ],
  },
};

/* ---------- The Calm Calculator ---------- */

export const calculator = {
  intro:
    "The Calm Calculator shows compound growth with your own numbers — no advertising, no sign-up, no phone number requested. You set the assumed annual rate; the tool only does the arithmetic.",
  fields: {
    principal: { label: "Initial capital", hint: "In Toman, e.g. 50,000,000" },
    monthly: { label: "Monthly deposit", hint: "In Toman; enter 0 if you deposit nothing" },
    rate: { label: "Assumed annual rate", hint: "Percent, e.g. 25" },
    years: { label: "Years", hint: "Your investment horizon" },
  },
  assumptionTitle: "Assumptions of the calculation",
  assumptions: [
    "The assumed annual rate is held constant over the whole horizon; real market returns swing from one year to the next.",
    "Compounding is computed monthly (an effective annual rate) and the monthly deposit is added at the end of each month.",
    "Tax on profit, transaction costs and inflation are not included; the balance shown is nominal.",
    "This tool is educational, not investment advice; for a real portfolio, talk to a fee-only advisor.",
  ],
  warnTitle: "An assumption, not a guarantee",
  warnText:
    "The number in this table comes from one fixed hypothetical rate, not from the market. No rate in the market is guaranteed and the real path of your capital will rise and fall. This calculation marks the boundary of planning; it does not predict the result.",
  results: { final: "Balance at the end of the period", deposits: "Total deposits", growth: "Cumulative growth" },
  tableHead: ["Year", "Deposits to date", "Balance at year end", "Cumulative growth"],
};

/* ---------- Team ---------- */

export const team = {
  lead:
    "Six people, one room, no salespeople. Every member of the team earns only advisory fees and none receives product commissions — that same rule has shaped the team's composition.",
  image: {
    src: "/img/sarmayen/team-table.webp",
    alt: "The Sarmaye-negar meeting table with printed reports and two glasses of tea",
    caption: "The Sarmaye-negar meeting room — printed reports pass across this table before every session.",
  },
  members: [
    {
      name: "Mehrdad Ansari",
      role: "Co-founder; markets & asset allocation",
      note: "Fifteen years of capital-market analysis; before Sarmaye-negar, three years on the investment committee of a pension fund.",
    },
    {
      name: "Shirin Kashani",
      role: "Co-founder; household financial planning",
      note: "Holds an MSc in finance; specialist in household budgeting and emergency funds; writes the “number” section of the quarterly report.",
    },
    {
      name: "Bahram Yeganeh",
      role: "Quantitative analysis & data",
      note: "The scenarios of the Calm Calculator and the appendix tables of the reports come out of this desk.",
    },
    {
      name: "Leila Samiei",
      role: "Portfolio review & risk",
      note: "The independent second opinion for portfolios built elsewhere; blunt, written, and free of sales advice.",
    },
    {
      name: "Arman Moghadam",
      role: "Retirement & life insurance",
      note: "Post-work income planning; compares every insurance proposal directly with the companies, without middlemen.",
    },
    {
      name: "Negar Tehrani",
      role: "Editorial & investor relations",
      note: "Keeps the texts readable, schedules the sessions, and does not let risk reminders be cut from the copy.",
    },
  ],
};

/* ---------- About ---------- */

export const about = {
  manifestTitle: "Manifesto: we sell no products",
  manifesto:
    "We have nothing to sell; that alone removes our only conflict of interest. The fee comes from you, so the loyalty is to you as well. If that rule is ever broken, this page is the first place we will announce it.",
  methodologyTitle: "Open methodology",
  methodology: [
    "Every issue of “Number & Interpretation” carries an appendix: data sources, formulas and the limits of the calculation. If you disagree with our rates or our method, you can reproduce all of it and show us where we are wrong.",
    "The rates you see in the samples and charts are hypothetical and invented; their purpose is to demonstrate a method, not to describe the market. Wherever a real figure appears, its source is quoted in the same paragraph.",
    "The Calm Calculator runs on the same formulas as the appendices; no number on this site has two methods.",
  ],
  ethicsTitle: "Code of ethics",
  ethics: [
    "We take no commission from any financial product that pays one; if a product is named, it is for comparison, not for sale.",
    "Any potential conflict of interest in a project is declared in writing before work begins.",
    "Every figure or return quoted in the reports has its calculation method open in that issue's appendix.",
    "A risk reminder is an inseparable part of any return discussion — on the site, in the session and in the report.",
    "We state the boundary of our knowledge; questions outside our expertise are answered by referral to the right specialist, not by guesswork.",
    "Clients' financial data is used only for that project and is wiped from our machines when the work ends.",
  ],
  sinceNote:
    "Sarmaye-negar has worked from Tehran since autumn 2015. To date, no issue of the quarterly report has been published more than two weeks late, and no product has ever been sold.",
};

/* ---------- Contact ---------- */

export const contact = {
  address: "Tehran, Valiasr Street, above Parkway, Nilufar Alley, No. 21, second floor",
  phone: "021-88743520",
  email: "desk@sarmayenegar.ir",
  hours: "Saturday to Tuesday, 9:00–17:00",
  freeNote:
    "The first session is one hour, free of charge and without commitment. Bring statements, receipts or a portfolio report if you have them; if you don't, that is fine — we start from there.",
  form: {
    topics: [
      "Household financial planning",
      "Portfolio & asset review",
      "Retirement planning",
      "Workshops & sessions",
      "Something else",
    ],
    nameField: "Full name",
    emailField: "Email",
    topicField: "Topic of the session",
    messageField: "A few sentences about your situation and your question",
    messageHint: "For example: your goal horizon, the rough size of your assets, and what you have done so far.",
    submit: "Request a session",
    note: "This form is a demo; no real reply is sent and the data is stored only in your own browser.",
    successTitle: "Your request has been recorded",
    successNote:
      "We usually call within two business days to arrange the first session. Keep the tracking code; we will ask for it on the phone.",
    sessionsTitle: "Requests recorded in this browser",
    sessionsEmpty: "No request has been recorded in this browser yet.",
    remove: "Remove",
  },
};

export const pageMetaMap = {
  home: {
    title: "Sarmaye-negar — independent fee-only investment advice, no product sales",
    description:
      "Household financial planning, portfolio review and retirement planning under a fee-only model; no commissions and no product sales. The quarterly “Number & Interpretation” report with an open methodology.",
  },
  khadamat: {
    title: "Services and the fee model",
    description:
      "Sarmaye-negar's four services with written boundaries: exactly what we do and what we don't; from household financial planning to workshops.",
  },
  didgahha: {
    title: "Perspectives — the quarterly report “Number & Interpretation”",
    description:
      "The index of Sarmaye-negar's analytical reports with a topic filter; inflation, concentration risk, household financial planning and investor behavior.",
  },
  tahlil14: {
    title: "Analysis No. 14 — real return after inflation",
    description:
      "A five-year calculation of the real return of a hypothetical deposit against inflation; the number, the interpretation and takeaways for action, with a risk reminder.",
  },
  tahlil13: {
    title: "Analysis No. 13 — concentration and household portfolio risk",
    description:
      "Two hypothetical portfolios, concentrated and diversified, compared over six years; close returns, different paths, and a suggested cap for any single asset.",
  },
  mohasebe: {
    title: "The Calm Calculator",
    description:
      "Compound growth with an initial capital, monthly deposits and an assumed rate; a year-by-year table, a live chart and transparent assumptions.",
  },
  team: {
    title: "The team",
    description: "The six members of Sarmaye-negar, each person's craft, and the fee-only rule that shaped the team.",
  },
  about: {
    title: "About — manifesto and code of ethics",
    description:
      "Sarmaye-negar's no-product-sales manifesto, the open methodology of the reports and a six-point code of ethics.",
  },
  contact: {
    title: "Contact and session request",
    description:
      "The first session is one hour, free of charge and without commitment; record a request with a tracking code and find the office's contact details.",
  },
} as const;

/* ---------- Money helper (matches the shared demo currency) ---------- */

export const tomanEn = (n: number) => n.toLocaleString("en-US") + " Toman";

/* ---------- Chart helper (pure and server-safe) ---------- */

/** Points of one SVG polyline from an array of values, in viewBox units. */
export function pointsOf(
  ys: number[],
  w: number,
  h: number,
  pad: { t?: number; b?: number; s?: number; e?: number } = {},
  bounds?: { min?: number; max?: number },
): string {
  const t = pad.t ?? 14;
  const b = pad.b ?? 22;
  const s = pad.s ?? 10;
  const e = pad.e ?? 10;
  const min = bounds?.min ?? Math.min(...ys);
  const max = bounds?.max ?? Math.max(...ys);
  const span = max - min || 1;
  const step = ys.length > 1 ? (w - s - e) / (ys.length - 1) : 0;
  return ys
    .map((y, i) => {
      const x = s + i * step;
      const py = t + (1 - (y - min) / span) * (h - t - b);
      return `${x.toFixed(1)},${py.toFixed(1)}`;
    })
    .join(" ");
}
