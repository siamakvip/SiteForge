/* content.ts — all copy and data for Lissan AI.
 * Tone: technical, dry, honest. No hype words, no exclamation marks.
 * Everything the JSX renders lives here. */

export const brand = {
  name: "Lissan AI",
  tagline: "Grounded answers over your own documents",
  version: "v0.9.4",
  email: "hello@lissan.ai",
};

export const nav = [
  { href: "/lissan-ai/", label: "Home", key: "home" },
  { href: "/lissan-ai/product/", label: "Product", key: "product" },
  { href: "/lissan-ai/docs/", label: "Docs", key: "docs" },
  { href: "/lissan-ai/pricing/", label: "Pricing", key: "pricing" },
  { href: "/lissan-ai/playground/", label: "Playground", key: "playground" },
  { href: "/lissan-ai/about/", label: "About", key: "about" },
];

export const hero = {
  title: ["Answers your", "documents can back up."],
  lead:
    "Lissan AI is a retrieval toolkit for teams that need sourced answers, not improvised ones. Connect a document store, ask in plain language, and get a reply with citations to the passages it used.",
  meta: ["Reader model only, no parametric memory", "Page-level citations", "Refuses when retrieval fails"],
  ctas: [
    { href: "/lissan-ai/playground/", label: "Open the playground" },
    { href: "/lissan-ai/docs/", label: "Read the docs" },
  ],
};

/* ---------- playground console (shared by home hero and /playground) ---------- */

export type Cite = { id: string; label: string };
export type ChatPair = { keys: string[]; text: string; cites: Cite[] };

export const chat = {
  panelTitle: "lissan playground",
  demoLabel: "Demo mode — canned responses, nothing leaves this page.",
  inputLabel: "Ask a question",
  sendLabel: "Ask",
  resetLabel: "Reset",
  placeholder: "Ask about grounding, sources, deployment…",
  suggestions: [
    "How does grounding work",
    "What sources can I connect",
    "Can this run on-premise",
    "What happens when retrieval fails",
  ],
  greeting:
    "Ask a question and I will answer from the indexed sample set, with citations. The demo runs entirely in this page.",
  pairs: [
    {
      keys: ["ground", "grounding", "cite", "citation", "source", "trust", "accurate"],
      text:
        "Grounding is a hard constraint, not a post-check. Retrieval runs first, against passages indexed from your documents. The reader model sees only those passages and the question, and each sentence it writes must be supported by at least one of them [1]. If nothing clears the similarity floor, it returns a refusal instead of a guess [2].",
      cites: [
        { id: "1", label: "Q3-handbook.pdf p.12" },
        { id: "2", label: "architecture.md §retrieval" },
      ],
    },
    {
      keys: ["connect", "connector", "drive", "sharepoint", "s3", "notion", "import", "sync", "upload"],
      text:
        "Sources connect through the ingester: S3 buckets, SharePoint, shared drives, or a plain folder of PDFs. Sync runs on a schedule you set, and access rules carry through, so a person only ever asks against documents they can already read [1]. Format and size limits are listed in the connectors reference [2].",
      cites: [
        { id: "1", label: "security-brief.pdf p.3" },
        { id: "2", label: "connectors.md p.1" },
      ],
    },
    {
      keys: ["premise", "on-prem", "deploy", "host", "cloud", "self", "gpu", "install"],
      text:
        "The hosted service runs in a single region with no cross-border storage. For regulated environments, the reader model and the index ship as containers and run inside your own network; the smallest deployment is one GPU node and two CPU workers [1]. Both modes expose the same API, so application code does not change [2].",
      cites: [
        { id: "1", label: "deployment-guide.pdf p.7" },
        { id: "2", label: "api-reference.md §endpoints" },
      ],
    },
    {
      keys: ["fail", "refuse", "refusal", "missing", "cannot", "no answer", "error", "floor"],
      text:
        "If retrieval returns nothing above the similarity floor, the assistant refuses and says so, including the query it attempted [1]. Refusals are first-class results: the trace includes the closest passages and their scores, so you can tell a genuine gap in the corpus from an indexing problem [2].",
      cites: [
        { id: "1", label: "Q3-handbook.pdf p.14" },
        { id: "2", label: "trace-spec.md §refusals" },
      ],
    },
    {
      keys: ["refund", "price", "pricing", "plan", "seat", "billing", "cost", "invoice"],
      text:
        "Annual plans can be refunded pro rata within the first 30 days; monthly plans stop at the end of the billing period [1]. Seat changes take effect on the next invoice, and downgrades keep the higher allowance until then [2]. This answer comes from the sample handbook, not your documents.",
      cites: [
        { id: "1", label: "Q3-handbook.pdf p.12" },
        { id: "2", label: "billing-notes.md p.2" },
      ],
    },
  ] as ChatPair[],
  fallback: {
    keys: [] as string[],
    text:
      "The demo build carries five scripted answers, so most free-form questions miss. Pick a suggestion below, or read the docs for how the real service behaves.",
    cites: [] as Cite[],
  },
};

/* ---------- home: pipeline steps ---------- */

export const pipeline = [
  {
    num: "01",
    title: "Ingest",
    text:
      "Documents are chunked at 512 tokens, embedded, and written to the index. Syncs are incremental; a changed page re-embeds without a full rebuild.",
  },
  {
    num: "02",
    title: "Retrieve",
    text:
      "Each question returns the top passages above a cosine floor of 0.31. Nothing below the floor reaches the reader, which is why the model cannot pad weak evidence into an answer.",
  },
  {
    num: "03",
    title: "Answer",
    text:
      "The reader writes from the retrieved passages alone and attaches a citation to every supported claim. The trace JSON records every chunk, score, and refusal reason.",
  },
];

export const refusalTrace = {
  title: "trace — refusal",
  lines: [
    "query: \"What is the Vista project budget\"",
    "retrieval: 0 passages above floor (best 0.22)",
    "result: refusal",
    "note: no passage in acme-handbooks mentions Vista",
  ],
};

export const homeLimits = {
  title: "Known limits",
  items: [
    "Answers are English-first; German, French, and Japanese documents are supported for retrieval, not for answering.",
    "Citations are page-level. Sentence-level maps only appear for born-digital PDFs.",
    "Scanned tables need the OCR tier and add 1 to 3 seconds per document.",
    "A single answer reads at most 8 sources; wider questions need to be split.",
    "The reader has no parametric memory, so it cannot answer outside the index.",
    "Streaming is token-level; citation events arrive after the final token.",
  ],
};

export const ctaBand = {
  title: "Try it against the sample corpus",
  text:
    "The playground streams canned answers from an indexed handbook set. For a pilot on your own documents, contact us and we will size the deployment.",
  ctas: [
    { href: "/lissan-ai/playground/", label: "Open the playground" },
    { href: "/lissan-ai/contact/", label: "Request a pilot" },
  ],
};

/* ---------- product page ---------- */

export const product = {
  lead:
    "Three capabilities, one contract: the model answers only from retrieved passages, and every response exposes the evidence it used.",
  capabilities: [
    {
      num: "01",
      title: "Grounded generation",
      text:
        "Sentences are bound to passages at generation time. A supported claim carries a citation marker; an unsupported one is dropped before it reaches you. There is no confidence slider to tune — the rule is binary.",
      mock: "answer" as const,
    },
    {
      num: "02",
      title: "Source management",
      text:
        "Connectors for S3, SharePoint, shared drives, and plain folders. Access rules carry through from the source system, sync runs on a schedule, and every document keeps a version, so answers can be pinned to the revision that was current when they were written.",
      mock: "sources" as const,
    },
    {
      num: "03",
      title: "Trace and evaluation",
      text:
        "Every response returns a trace: the chunks retrieved, their similarity scores, the passages each sentence drew from, and the refusal reason when nothing qualified. Export traces as JSON and score them with your own rubric.",
      mock: "trace" as const,
    },
  ],
  answerMock: {
    title: "response — grounded",
    text: "Annual plans can be refunded pro rata within the first 30 days [1]. Seat changes apply on the next invoice [2].",
    cites: [
      { id: "1", label: "Q3-handbook.pdf p.12" },
      { id: "2", label: "billing-notes.md p.2" },
    ] as Cite[],
  },
  sourcesMock: {
    title: "sources — acme-handbooks",
    head: ["document", "kind", "status", "size"],
    rows: [
      ["Q3-handbook.pdf", "born-digital", "synced 09:14", "412 pages"],
      ["security-brief.pdf", "born-digital", "synced 09:14", "18 pages"],
      ["onboarding-pack.pdf", "scanned, OCR", "synced 08:40", "96 pages"],
      ["release-notes.md", "markdown", "synced 09:14", "31 revisions"],
    ],
  },
  traceMock: {
    title: "trace — request 4f2a",
    lines: [
      "{",
      "  \"query\": \"refund window for annual plans\",",
      "  \"retrieved\": [",
      "    { \"doc\": \"Q3-handbook.pdf\", \"page\": 12, \"score\": 0.71 },",
      "    { \"doc\": \"billing-notes.md\", \"page\": 2, \"score\": 0.64 }",
      "  ],",
      "  \"floor\": 0.31,",
      "  \"citations_used\": [1, 2],",
      "  \"refusal\": null",
      "}",
    ],
  },
  deployment: [
    {
      title: "Hosted",
      text: "Single region, no cross-border storage. We run the ingester, the index, and the reader; you keep ownership of the documents.",
    },
    {
      title: "On-premise",
      text: "The reader and index ship as containers. One GPU node and two CPU workers cover the smallest deployment; the API surface is identical to hosted.",
    },
    {
      title: "Hybrid",
      text: "Index on your infrastructure, hosted burst capacity for peaks. Documents never leave the network in hybrid mode.",
    },
  ],
  honestyNote:
    "No component of Lissan trains on customer documents. The reader model is updated on licensed corpora and synthetic grounded dialogues, and the update log is public.",
};

/* ---------- docs page ---------- */

export const docs = {
  lead:
    "The service has one verb. You send a question against a source; you get an answer, citations, and a trace. Everything below runs against v0.9.4.",
  diagramCaption:
    "Pipeline: documents flow through ingest and indexing; the reader sees only retrieved passages, and citations trace back to the index.",
  quickstart: {
    title: "Quickstart",
    text: "Install the SDK, point it at a source, ask. The default call is blocking; set stream to true for token-level events.",
    lang: "TypeScript",
    code: `import { Lissan } from "@lissan/sdk";

const lissan = new Lissan({
  source: "s3://acme-handbooks",
  region: "eu-central-1",
});

const run = await lissan.ask({
  question: "What is the refund window for annual plans?",
  maxSources: 4,
});

console.log(run.answer);
// "Annual plans can be refunded pro rata within 30 days [1]."
console.log(run.citations);
// [{ id: 1, doc: "Q3-handbook.pdf", page: 12 }]`,
  },
  streaming: {
    title: "Streaming",
    text: "Token events arrive in order. The citation event is emitted once, after the final token, and carries the full source list.",
    lang: "TypeScript",
    code: `const stream = await lissan.ask({
  question: "Summarize the onboarding checklist",
  stream: true,
});

for await (const event of stream) {
  if (event.type === "token") process.stdout.write(event.text);
  if (event.type === "citation") console.log(event.sources);
}`,
  },
  rest: {
    title: "REST",
    text: "The same contract over HTTPS for environments without the SDK. Keys are scoped per source and rotate without downtime.",
    lang: "cURL",
    code: `curl -s https://api.lissan.ai/v1/ask \\
  -H "Authorization: Bearer $LISSAN_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "question": "Who approves expense reports over $500?",
    "source": "acme-handbooks"
  }'`,
  },
  limits: {
    title: "Service limits and budgets",
    note:
      "These are the current operating limits of the service, not benchmark results. Latency depends on corpus size and document kind; the 30 second ceiling is a hard timeout, after which the request fails with a partial trace.",
    head: ["Parameter", "Value"],
    rows: [
      ["Max documents per source", "5,000"],
      ["Max pages per document", "400 (1,200 with OCR tier)"],
      ["Chunk size", "512 tokens, 64 overlap"],
      ["Retrieval floor", "cosine 0.31"],
      ["Max sources read per answer", "8"],
      ["Hard timeout", "30 s per request"],
      ["Rate limit", "60 requests/min per API key"],
      ["Answer language", "English"],
    ],
  },
  auth: {
    title: "Authentication",
    text:
      "Keys carry a source scope and a read-only or write scope. Write scope is only needed for the ingester; asking is always read-only. Rotated keys overlap for 24 hours so deploys do not drop traffic.",
  },
};

/* ---------- pricing page ---------- */

export type Tier = {
  name: string;
  key: string;
  blurb: string;
  priceMonthly: string;
  priceAnnual: string;
  billingNote: string;
  featured?: boolean;
  cta: { href: string; label: string };
};

export const pricing = {
  lead:
    "Three plans, priced per seat in USD. Questions above plan allowance are throttled, never billed as overage.",
  toggleLabel: "Billing period",
  annualLabel: "Annual",
  monthlyLabel: "Monthly",
  annualNote: "Annual is invoiced once a year and works out to about two months free against monthly pricing.",
  tiers: [
    {
      name: "Solo",
      key: "solo",
      blurb: "For evaluating grounding on a real corpus.",
      priceMonthly: "$0",
      priceAnnual: "$0",
      billingNote: "free, no card",
      cta: { href: "/lissan-ai/playground/", label: "Start free" },
    },
    {
      name: "Team",
      key: "team",
      blurb: "For content and support teams working from shared handbooks.",
      priceMonthly: "$59",
      priceAnnual: "$49",
      billingNote: "per seat / month",
      featured: true,
      cta: { href: "/lissan-ai/contact/", label: "Start a pilot" },
    },
    {
      name: "Scale",
      key: "scale",
      blurb: "For regulated environments and on-premise deployments.",
      priceMonthly: "Custom",
      priceAnnual: "Custom",
      billingNote: "annual agreement",
      cta: { href: "/lissan-ai/contact/", label: "Talk to us" },
    },
  ] as Tier[],
  tableHead: ["", "Solo", "Team", "Scale"],
  rows: [
    ["Sources", "1", "Up to 20", "Dedicated, unlimited"],
    ["Questions", "200 per month", "Fair use", "Contracted volume"],
    ["Deployment", "Hosted", "Hosted", "On-prem or hosted"],
    ["Trace export", "Not included", "JSON", "JSON"],
    ["Access rules", "Single workspace", "Source-level ACL", "SSO and SCIM"],
    ["Support", "Community", "Priority email", "SLA, named engineer"],
  ],
  included: {
    title: "Every plan includes",
    items: [
      "Page-level citations and the full trace JSON on every response",
      "Refusal behavior with the closest passages and scores",
      "Versioned sources — answers pin to the revision they read",
      "No training on your documents, on any tier",
    ],
  },
};

/* ---------- playground page ---------- */

export const playgroundPage = {
  lead:
    "The console below streams the same canned answers the product ships with, word by word, over the sample handbook set. Click a citation chip to highlight it; reset clears the transcript.",
  doesTitle: "What the demo does",
  does: [
    "Streams word-by-word in the browser",
    "Maps questions to scripted answers by keyword",
    "Renders citation chips that highlight on click",
  ],
  doesNotTitle: "What it does not do",
  doesNot: [
    "No model runs here and no server is involved",
    "Free-form questions get the honest fallback answer",
    "Nothing you type is stored after you leave the page",
  ],
};

/* ---------- about page ---------- */

export const about = {
  lead:
    "Lissan AI is a small company building one thing: a reader that answers from documents and shows its sources, or refuses.",
  story: [
    "We started Lissan after years of maintaining internal wikis that nobody could search usefully. The problem was never storage; it was trust. A search result gives you a document to read. An answer engine gives you a sentence to act on, and acting on an unsourced sentence is how mistakes compound.",
    "So we removed the part that improvises. The reader model has no parametric memory at inference: it writes from retrieved passages or it refuses. That constraint costs us answer coverage on thin corpora, and we think that is the right trade for a tool people rely on at work.",
  ],
  modelCard: {
    title: "Model card — lissan-ground-1",
    head: ["Field", "Value"],
    rows: [
      ["Role", "Reader over retrieved passages; retrieval is a separate component"],
      ["Base", "7B instruct-tuned decoder"],
      ["Context", "16,384 tokens (question, passages, history)"],
      ["Parametric memory", "Disabled at inference"],
      ["Training data", "Licensed corpora and synthetic grounded dialogues"],
      ["Refusal", "Enforced at generation; refusal text is fixed"],
      ["Languages", "Answers in English; retrieval over en, de, fr, ja"],
      ["Release", "v0.9.4, February 2025"],
    ],
  },
  team: [
    {
      name: "Dana Whitfield",
      role: "Cofounder, retrieval systems",
      note: "Previously built search infrastructure for a logistics platform; joined the industry convinced that recall is a product decision, not an afterthought.",
    },
    {
      name: "Arun Mehta",
      role: "Cofounder, model training",
      note: "Trains and evaluates the reader; maintains the refusal constraint and the update log.",
    },
    {
      name: "Petra Lindqvist",
      role: "Evaluation lead",
      note: "Owns the grounded-answer benchmark suite used internally and the trace-based scoring rubric shipped with the SDK.",
    },
    {
      name: "Sam Okafor",
      role: "Developer experience",
      note: "Writes the SDK, the docs, and most of the error messages you will read.",
    },
  ],
  limitationsTitle: "What the model does not do",
  limitations: [
    "It cannot answer from general knowledge. Anything outside the index gets a refusal.",
    "It does not aggregate across more than 8 sources in one answer.",
    "It is not a translator; it retrieves multilingual documents but answers in English.",
    "It does not perform actions — no writing to systems, no sending messages.",
    "It cannot audit its own accuracy; score traces with your own rubric.",
  ],
};

/* ---------- contact page ---------- */

export const contact = {
  lead:
    "For pilots, we ask for the corpus you want to test against and the three questions your team asks most. Everything else is conversation.",
  email: brand.email,
  responseNote: "We reply within two business days.",
  infoTitle: "What helps us respond faster",
  infoItems: [
    "Document volume: how many files, and where they live",
    "Deployment preference: hosted, on-premise, or undecided",
    "The questions you want answered from those documents",
  ],
  topics: ["Product question", "Pilot on a real corpus", "Documentation", "Other"],
  formNote: "This form is a demo. Nothing is sent and nothing is stored on a server.",
  successNote:
    "In the production site this message would reach the team by email. This demo only confirms locally.",
};

/* ---------- metadata ---------- */

export const pageMetaMap = {
  home: {
    title: "Grounded answers over your own documents",
    description:
      "Lissan AI is a retrieval toolkit that answers from your documents with page-level citations, and refuses when retrieval fails.",
  },
  product: {
    title: "Product",
    description:
      "Grounded generation, source management, and full traces: the three capabilities behind every Lissan AI response.",
  },
  docs: {
    title: "Docs",
    description: "Quickstart, streaming, REST reference, and current service limits for Lissan AI v0.9.4.",
  },
  pricing: {
    title: "Pricing",
    description: "Three plans priced per seat in USD, from free evaluation to on-premise deployments.",
  },
  playground: {
    title: "Playground",
    description:
      "A browser-only demo of the Lissan console: word-by-word streaming, citation chips, and honest fallbacks.",
  },
  about: {
    title: "About",
    description: "The team behind Lissan AI, the model card for lissan-ground-1, and the limits we publish.",
  },
  contact: {
    title: "Contact",
    description: "Request a pilot on your own corpus or ask a product question.",
  },
} as const;
