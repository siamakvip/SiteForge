// End-to-end HTTP + DB acceptance for the GROWTH & OFFERS ENGINE (phase 1).
//
//   A. clean slate — no active offers → every placement returns []
//   B. admin creates + activates an audience-gated offer
//   C. targeting: matching customer sees it, mismatched customer gets []
//   D. impression + click beacons recorded; duplicate impression is idempotent
//   E. frequency cap (perDay) stops the offer after the quota
//   F. dismissal arms the suppression window
//   G. marketing opt-out hides marketing offers; essential offer still serves
//   H. admin analytics counts the funnel (impressions/clicks per offer)
//   I. admin preview is a dry-run (no events written)
//   J. segments: system segments listed, protected from delete; custom CRUD
//   K. campaigns: status machine enforced (DRAFT→COMPLETED rejected)
//   L. auth: offers/events APIs reject unauthenticated callers
//
// Run with the app up (inline worker, seeded admin):
//   npx tsx scripts/e2e-growth.mjs [baseUrl]

import process from "node:process";
import "dotenv/config";

const BASE = process.argv[2] ?? "http://127.0.0.1:3000";
const stamp = Date.now();
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? "admin@siteforge.dev";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "Admin1234!";

let failed = 0;
function check(label, cond, detail) {
  console.log(`${cond ? "PASS" : "FAIL"} — ${label}${detail !== undefined ? ` (${detail})` : ""}`);
  if (!cond) failed += 1;
}

function makeApi(cookieJar) {
  return async function api(method, path, body, headers = {}) {
    const res = await fetch(BASE + path, {
      method,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(cookieJar.cookie ? { Cookie: cookieJar.cookie } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      redirect: "manual",
    });
    const setCookie = res.headers.get("set-cookie");
    if (setCookie && setCookie.includes("sf_session=")) cookieJar.cookie = setCookie.split(";")[0];
    const raw = await res.text();
    let json = null;
    try {
      json = JSON.parse(raw);
    } catch {
      /* HTML pages */
    }
    return { status: res.status, json, res, text: raw };
  };
}

const adminJar = { cookie: "" };
const aJar = { cookie: "" };
const bJar = { cookie: "" };
const admin = makeApi(adminJar);
const A = makeApi(aJar);
const B = makeApi(bJar);

async function registerUser(api, email) {
  const res = await api("POST", "/api/auth/register", {
    email,
    password: "UserPass123!",
    name: "E2E Growth User",
  });
  if (res.status !== 200 && res.status !== 409) throw new Error(`register failed: ${res.status} ${JSON.stringify(res.json)}`);
  await api("POST", "/api/auth/login", { email, password: "UserPass123!" });
}

let pdb = null;

async function main() {
  if (!process.env.DATABASE_URL || process.env.DATABASE_URL.startsWith("file:")) {
    process.env.DATABASE_URL = "postgresql://siteforge@127.0.0.1:5433/siteforge";
  }
  const { PrismaClient } = await import("../src/generated/prisma/client");
  const { PrismaPg } = await import("@prisma/adapter-pg");
  pdb = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

  // ---------- setup ----------
  // Archive leftovers from earlier runs — the engine is stateful across runs
  // (previous essential offers would otherwise serve to today's users).
  await pdb.growthOffer.updateMany({
    where: { slug: { startsWith: "e2e-" } },
    data: { status: "ARCHIVED" },
  });
  await pdb.growthEvent.deleteMany({ where: { offer: { slug: { startsWith: "e2e-" } } } });
  await pdb.growthOfferState.deleteMany({ where: { offer: { slug: { startsWith: "e2e-" } } } });

  // ---------- setup ----------
  const login = await admin("POST", "/api/auth/login", { email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
  check("admin login", login.status === 200, login.status);

  const emailA = `growth-a-${stamp}@e2e.test`;
  const emailB = `growth-b-${stamp}@e2e.test`;
  await registerUser(A, emailA);
  await registerUser(B, emailB);

  const aUser = await pdb.user.findUnique({ where: { email: emailA }, select: { id: true } });
  const bUser = await pdb.user.findUnique({ where: { email: emailB }, select: { id: true } });

  // ---------- A. clean slate ----------
  const empty = await A("GET", "/api/growth/offers?placement=dashboard");
  check("A: offers API ok for fresh customer", empty.status === 200 && Array.isArray(empty.json.offers), JSON.stringify(empty.json));
  check("A: no offers on empty engine", empty.json.offers.length === 0);
  const unknownPlacement = await A("GET", "/api/growth/offers?placement=not-a-place");
  check("A: unknown placement → 400 GROWTH_PLACEMENT_UNKNOWN", unknownPlacement.status === 400 && unknownPlacement.json?.code === "GROWTH_PLACEMENT_UNKNOWN", unknownPlacement.status);

  // ---------- B. create + activate an audience-gated offer ----------
  const created = await admin("POST", "/api/admin/growth/offers", {
    slug: `e2e-ai-credits-${stamp}`,
    type: "USAGE_UPGRADE",
    titleEn: "Need more AI?",
    titleFa: "هوش مصنوعی بیشتر",
    descEn: "Top up your AI credits.",
    descFa: "اعتبار هوش مصنوعی",
    productKind: "catalog",
    productSku: "ai-credit.small",
    placements: ["dashboard", "dashboard_recommended"],
    audienceJson: { segments: ["ai-frequent"] },
    ctaEn: "Get credits",
    ctaFa: "دریافت اعتبار",
    ctaHref: "/dashboard/billing",
    priority: 5,
    status: "DRAFT",
    frequencyJson: { perDay: 2, perWeek: 10, cooldownHours: 0, dismissDays: 7 },
  });
  check("B: admin creates offer (DRAFT)", created.status === 201, JSON.stringify(created.json));
  const offerId = created.json?.offer?.id;

  const draftServe = await A("GET", "/api/growth/offers?placement=dashboard");
  check("B: DRAFT offer is NOT served", draftServe.json.offers.length === 0);

  const badProduct = await admin("POST", "/api/admin/growth/offers", {
    slug: `e2e-bad-sku-${stamp}`,
    type: "UPSELL",
    titleEn: "x", titleFa: "x",
    placements: ["dashboard"],
    productKind: "catalog",
    productSku: "no.such.sku",
  });
  check("B: offer with unknown catalog SKU rejected", badProduct.status === 400, JSON.stringify(badProduct.json));

  const activated = await admin("PATCH", `/api/admin/growth/offers/${offerId}`, { status: "ACTIVE" });
  check("B: admin activates offer", activated.status === 200 && activated.json.offer.status === "ACTIVE");

  // ---------- C. targeting ----------
  // Customer A: make them match the ai-frequent segment (≥50% utilization).
  // No real AI calls needed — segment rules read AiCall; instead grant a tiny
  // quota override so utilization is 100%.
  await pdb.user.update({ where: { id: aUser.id }, data: { tokenQuotaOverride: 100 } });
  await pdb.aiCall.create({
    data: { userId: aUser.id, purpose: "PLAN", model: "mock", provider: "mock", inputTokens: 60, outputTokens: 60 },
  });

  const aServe = await A("GET", "/api/growth/offers?placement=dashboard");
  check("C: matching customer receives the offer", aServe.json.offers.length === 1 && aServe.json.offers[0].slug.startsWith("e2e-ai-credits"), JSON.stringify(aServe.json));
  const servedOffer = aServe.json.offers[0];
  check("C: served offer carries eventId + internal CTA href", Boolean(servedOffer.eventId) && servedOffer.cta.href.startsWith("/dashboard/billing"), servedOffer.cta?.href);
  check("C: CTA carries growth attribution param", servedOffer.cta.href.includes("growth="), servedOffer.cta.href);

  const bServe = await B("GET", "/api/growth/offers?placement=dashboard");
  check("C: non-matching customer gets empty array", bServe.json.offers.length === 0, JSON.stringify(bServe.json));

  const faServe = await A("GET", "/api/growth/offers?placement=dashboard_recommended&limit=1");
  check("C: other registered placement also serves the offer", faServe.json.offers.length === 1);

  // ---------- D. interaction beacons ----------
  const imp1 = await A("POST", "/api/growth/events", { eventId: servedOffer.eventId, type: "impression" });
  check("D: impression recorded", imp1.status === 200 && imp1.json.recorded === true, JSON.stringify(imp1.json));
  const imp2 = await A("POST", "/api/growth/events", { eventId: servedOffer.eventId, type: "impression" });
  check("D: duplicate impression is idempotent", imp2.status === 200 && imp2.json.duplicate === true, JSON.stringify(imp2.json));
  const click = await A("POST", "/api/growth/events", { eventId: servedOffer.eventId, type: "click" });
  check("D: click recorded", click.status === 200 && click.json.recorded === true);
  const foreign = await B("POST", "/api/growth/events", { eventId: servedOffer.eventId, type: "click" });
  check("D: customer B cannot beacon customer A's event (404)", foreign.status === 404, foreign.status);

  // ---------- E. frequency cap (perDay = 2) ----------
  await A("GET", "/api/growth/offers?placement=dashboard"); // second serve
  // Extract the second eventId and burn the second impression slot.
  const serve2 = await A("GET", "/api/growth/offers?placement=dashboard_recommended");
  if (serve2.json.offers.length === 1) {
    await A("POST", "/api/growth/events", { eventId: serve2.json.offers[0].eventId, type: "impression" });
    await A("POST", "/api/growth/events", { eventId: serve2.json.offers[0].eventId, type: "impression" }); // dup, ignored
  }
  const capped = await A("GET", "/api/growth/offers?placement=dashboard");
  check("E: perDay cap (2) stops further serving", capped.json.offers.length === 0, JSON.stringify(capped.json));

  // ---------- F. dismissal ----------
  // Raise the cap; dismissal window must still suppress.
  await admin("PATCH", `/api/admin/growth/offers/${offerId}`, { frequencyJson: { perDay: 50, cooldownHours: 0 } });
  const stateRow = await pdb.growthOfferState.findFirst({
    where: { customerId: aUser.id, offerId },
    select: { impressions: true, dismissedUntil: true, lastImpressionAt: true },
  });
  check("F: state counters track real impressions", stateRow && stateRow.impressions >= 1, JSON.stringify(stateRow));

  // Re-arm a fresh serve+impression+dismiss cycle.
  const serve3 = await A("GET", "/api/growth/offers?placement=dashboard");
  const dismissable = serve3.json.offers[0];
  if (dismissable) {
    const dismissed = await A("POST", "/api/growth/events", { eventId: dismissable.eventId, type: "dismiss" });
    check("F: dismiss recorded", dismissed.status === 200 && dismissed.json.recorded === true);
    const afterDismiss = await A("GET", "/api/growth/offers?placement=dashboard");
    check("F: dismissed offer suppressed on next serve", afterDismiss.json.offers.length === 0, JSON.stringify(afterDismiss.json));
    const dismissedUntil = (await pdb.growthOfferState.findFirst({ where: { customerId: aUser.id, offerId }, select: { dismissedUntil: true } }))?.dismissedUntil;
    check("F: dismissedUntil armed in DB", Boolean(dismissedUntil && dismissedUntil > new Date()), String(dismissedUntil));
  } else {
    check("F: offer still servable after cap raise", false, JSON.stringify(serve3.json));
  }

  // ---------- G. marketing opt-out vs essential ----------
  await pdb.user.update({ where: { id: aUser.id }, data: { marketingOptIn: false } });

  const marketingOffer = await admin("POST", "/api/admin/growth/offers", {
    slug: `e2e-marketing-${stamp}`,
    type: "UPSELL",
    titleEn: "Marketing offer", titleFa: "پیشنهاد بازاریابی",
    placements: ["dashboard"],
    audienceJson: { segments: ["ai-frequent"] },
    ctaHref: "/dashboard/billing",
    status: "ACTIVE",
  });
  check("G: marketing offer created", marketingOffer.status === 201);

  const essentialOffer = await admin("POST", "/api/admin/growth/offers", {
    slug: `e2e-essential-${stamp}`,
    type: "RENEWAL_REMINDER",
    titleEn: "Essential notice", titleFa: "اطلاعیه ضروری",
    placements: ["dashboard"],
    essential: true,
    status: "ACTIVE",
  });
  check("G: essential offer created", essentialOffer.status === 201);

  const optedOut = await A("GET", "/api/growth/offers?placement=dashboard&limit=8");
  const slugs = optedOut.json.offers.map((o) => o.slug);
  check("G: opted-out customer sees NO marketing offers", !slugs.some((s) => s.startsWith("e2e-marketing") || s.startsWith("e2e-ai-credits")), JSON.stringify(slugs));
  check("G: essential offer bypasses consent", slugs.includes(`e2e-essential-${stamp}`), JSON.stringify(slugs));
  await pdb.user.update({ where: { id: aUser.id }, data: { marketingOptIn: true } });

  // ---------- H. analytics ----------
  const analytics = await admin("GET", `/api/admin/growth/analytics?groupBy=offer&from=${new Date(Date.now() - 86_400_000).toISOString()}`);
  const row = analytics.json?.rows?.find((r) => r.key === offerId);
  check("H: analytics row exists for the offer", Boolean(row), JSON.stringify(analytics.json?.totals));
  check("H: impressions counted (≥1, dedup proof)", (row?.impressions ?? 0) >= 1, String(row?.impressions));
  check("H: clicks counted (exactly 1 — dedup)", (row?.clicks ?? 0) === 1, String(row?.clicks));
  check("H: served counted", (row?.served ?? 0) >= 1, String(row?.served));

  const byPlacement = await admin("GET", "/api/admin/growth/analytics?groupBy=placement");
  check("H: groupBy=placement works", byPlacement.status === 200 && Array.isArray(byPlacement.json.rows));

  // ---------- I. admin preview dry-run ----------
  const beforeCount = await pdb.growthEvent.count({ where: { customerId: aUser.id } });
  const preview = await admin("POST", "/api/admin/growth/preview", { placement: "dashboard", email: emailA, limit: 8 });
  check("I: preview returns offers", preview.status === 200 && preview.json.offers.length >= 1, JSON.stringify(preview.json.offers?.map((o) => o.slug)));
  const afterCount = await pdb.growthEvent.count({ where: { customerId: aUser.id } });
  check("I: preview writes ZERO events", beforeCount === afterCount, `${beforeCount} → ${afterCount}`);
  const previewFor = await admin("POST", "/api/admin/growth/preview", { placement: "dashboard", email: "ghost@nowhere.test" });
  check("I: preview with unknown email → 404", previewFor.status === 404, previewFor.status);

  // ---------- J. segments ----------
  const segList = await admin("GET", "/api/admin/growth/segments");
  const systemSegs = (segList.json?.segments ?? []).filter((s) => s.isSystem);
  check("J: system segments seeded", systemSegs.length >= 10, String(systemSegs.length));
  const sysDelete = await admin("DELETE", `/api/admin/growth/segments/${systemSegs[0].id}`);
  check("J: system segment delete refused", sysDelete.status === 409, sysDelete.status);

  const customSeg = await admin("POST", "/api/admin/growth/segments", {
    slug: `e2e-heavy-${stamp}`,
    nameEn: "E2E heavy users", nameFa: "کاربران سنگین تست",
    definitionJson: { cond: { field: "ai.utilizationPct", op: "gte", value: 50 } },
  });
  check("J: custom segment created", customSeg.status === 201, JSON.stringify(customSeg.json));
  const segUpdated = await admin("PATCH", `/api/admin/growth/segments/${customSeg.json.segment.id}`, { active: false });
  check("J: custom segment toggled inactive", segUpdated.status === 200 && segUpdated.json.segment.active === false);
  const segDeleted = await admin("DELETE", `/api/admin/growth/segments/${customSeg.json.segment.id}`);
  check("J: custom segment deleted", segDeleted.status === 200);

  // ---------- K. campaigns ----------
  const campaign = await admin("POST", "/api/admin/growth/campaigns", {
    slug: `e2e-camp-${stamp}`,
    name: "E2E campaign",
    status: "DRAFT",
    frequencyJson: { perDay: 1 },
    offerIds: [offerId],
  });
  check("K: campaign created", campaign.status === 201, JSON.stringify(campaign.json));

  const forbidden = await admin("PATCH", `/api/admin/growth/campaigns/${campaign.json.campaign.id}`, { status: "COMPLETED" });
  check("K: DRAFT→COMPLETED transition rejected", forbidden.status === 409, forbidden.status);

  const activated2 = await admin("PATCH", `/api/admin/growth/campaigns/${campaign.json.campaign.id}`, { status: "ACTIVE" });
  check("K: DRAFT→ACTIVE transition ok", activated2.status === 200 && activated2.json.campaign.status === "ACTIVE");
  const linkCheck = await pdb.growthOffer.findUnique({ where: { id: offerId }, select: { campaignId: true } });
  check("K: offer membership synced", linkCheck?.campaignId === campaign.json.campaign.id, String(linkCheck?.campaignId));

  // ---------- L. auth guards ----------
  const anon = makeApi({ cookie: "" });
  const anonOffers = await anon("GET", "/api/growth/offers?placement=dashboard");
  check("L: unauthenticated offers request rejected", anonOffers.status === 401, anonOffers.status);
  const anonEvents = await anon("POST", "/api/growth/events", { eventId: "x", type: "impression" });
  check("L: unauthenticated events request rejected", anonEvents.status === 401, anonEvents.status);
  const userAdminApi = await A("GET", "/api/admin/growth/offers");
  check("L: non-admin blocked from admin growth API", userAdminApi.status === 403, userAdminApi.status);

  // ---------- M. past-due financial guard (audit §1) ----------
  const pastDueOffer = await admin("POST", "/api/admin/growth/offers", {
    slug: `e2e-pastdue-${stamp}`,
    type: "UPSELL",
    titleEn: "Past-due marketing", titleFa: "بازاریابی برای بدهکار",
    placements: ["dashboard"],
    audienceJson: { segments: ["ai-frequent"] },
    ctaHref: "/dashboard/billing",
    status: "ACTIVE",
  });
  check("M: past-due marketing offer created", pastDueOffer.status === 201, JSON.stringify(pastDueOffer.json));

  const debtorEssential = await admin("POST", "/api/admin/growth/offers", {
    slug: `e2e-debtor-essential-${stamp}`,
    type: "RENEWAL_REMINDER",
    titleEn: "Essential notice for debtor", titleFa: "اطلاعیه ضروری",
    placements: ["dashboard"],
    essential: true,
    status: "ACTIVE",
  });
  check("M: essential offer for debtor created", debtorEssential.status === 201);

  await pdb.invoice.create({
    data: {
      invoiceNumber: `E2E-GROWTH-${stamp}`,
      userId: aUser.id,
      status: "PAST_DUE",
      currency: "USD",
      subtotalMinor: 1900n,
      totalMinor: 1900n,
      remainingMinor: 1900n,
      dueAt: new Date(Date.now() - 86_400_000),
    },
  });

  const debtorServe = await A("GET", "/api/growth/offers?placement=dashboard&limit=8");
  const debtorSlugs = debtorServe.json.offers.map((o) => o.slug);
  check("M: past-due customer sees NO new-sales marketing offers", !debtorSlugs.includes(`e2e-pastdue-${stamp}`), JSON.stringify(debtorSlugs));
  check("M: essential notice still serves for past-due customer", debtorSlugs.includes(`e2e-debtor-essential-${stamp}`), JSON.stringify(debtorSlugs));
  await pdb.invoice.delete({ where: { invoiceNumber: `E2E-GROWTH-${stamp}` } });

  // ---------- N. ownership suppression (audit §1: purchased SKUs never re-offered) ----------
  const e2eSku = `e2e.sku.${stamp}`;
  const product = await pdb.catalogProduct.create({
    data: { sku: e2eSku, name: "E2E owned product", category: "ai-credit", saleType: "ONE_TIME" },
  });
  const order = await pdb.order.create({
    data: {
      orderNumber: `E2E-GROWTH-${stamp}`,
      userId: aUser.id,
      status: "PAID",
      paymentStatus: "PAID",
      currency: "USD",
      subtotalMinor: 500n,
      totalMinor: 500n,
      items: { create: { sku: e2eSku, name: "E2E owned product", unitAmountMinor: 500n, totalMinor: 500n, currency: "USD" } },
    },
  });
  const ownedOffer = await admin("POST", "/api/admin/growth/offers", {
    slug: `e2e-owned-${stamp}`,
    type: "UPSELL",
    titleEn: "Buy the thing you own", titleFa: "خرید چیزی که دارید",
    placements: ["dashboard"],
    productKind: "catalog",
    productSku: e2eSku,
    status: "ACTIVE",
  });
  check("N: owned-SKU offer created", ownedOffer.status === 201, JSON.stringify(ownedOffer.json));
  const ownedServe = await A("GET", "/api/growth/offers?placement=dashboard&limit=8");
  check("N: purchased SKU is never re-offered", !ownedServe.json.offers.some((o) => o.slug === `e2e-owned-${stamp}`), JSON.stringify(ownedServe.json.offers.map((o) => o.slug)));

  // ---------- O. funnel ordering (audit §3): click before impression ----------
  const oServe = await A("GET", "/api/growth/offers?placement=profile_billing&limit=8");
  const oOffer = oServe.json.offers.find((o) => o.slug === `e2e-owned-${stamp}`);
  if (oOffer) {
    check("O: reserved setup — owned offer serves on profile_billing (not owned there)", true);
  }
  const ordOffer = await admin("POST", "/api/admin/growth/offers", {
    slug: `e2e-orderfunnel-${stamp}`,
    type: "FEATURE_DISCOVERY",
    titleEn: "Funnel order", titleFa: "ترتیب قیف",
    placements: ["profile_billing"],
    status: "ACTIVE",
    frequencyJson: { perDay: 20, perWeek: 40, cooldownHours: 0, dismissDays: 7 },
  });
  check("O: funnel offer created", ordOffer.status === 201);
  const oServe2 = await A("GET", "/api/growth/offers?placement=profile_billing&limit=8");
  const funnelOffer = oServe2.json.offers.find((o) => o.slug === `e2e-orderfunnel-${stamp}`);
  check("O: funnel offer served", Boolean(funnelOffer), JSON.stringify(oServe2.json.offers.map((o) => o.slug)));
  if (funnelOffer) {
    const earlyClick = await A("POST", "/api/growth/events", { eventId: funnelOffer.eventId, type: "click" });
    check("O: early click recorded (no prior impression)", earlyClick.status === 200 && earlyClick.json.recorded === true, JSON.stringify(earlyClick.json));
    const impRows = await pdb.growthEvent.count({ where: { servedEventId: funnelOffer.eventId, type: "IMPRESSION" } });
    check("O: IMPRESSION synthesized for the early click", impRows === 1, String(impRows));
    const lateImpression = await A("POST", "/api/growth/events", { eventId: funnelOffer.eventId, type: "impression" });
    check("O: late client impression is a duplicate (no double count)", lateImpression.status === 200 && lateImpression.json.duplicate === true, JSON.stringify(lateImpression.json));
    const impRows2 = await pdb.growthEvent.count({ where: { servedEventId: funnelOffer.eventId, type: "IMPRESSION" } });
    check("O: still exactly one IMPRESSION row", impRows2 === 1, String(impRows2));
    const stateRow2 = await pdb.growthOfferState.findFirst({ where: { customerId: aUser.id, offerId: ordOffer.json.offer.id }, select: { impressions: true, clicks: true } });
    check("O: state counters = 1 impression + 1 click", stateRow2?.impressions === 1 && stateRow2?.clicks === 1, JSON.stringify(stateRow2));
  }

  // ---------- P. ELIGIBLE row semantics (audit §7/§8) ----------
  const bEligible = await pdb.growthEvent.count({ where: { customerId: bUser.id, type: "ELIGIBLE" } });
  check("P: audience-failed candidates write ZERO ELIGIBLE rows", bEligible === 0, String(bEligible));
  const aEligible = await pdb.growthEvent.findMany({
    where: { customerId: aUser.id, type: "ELIGIBLE" },
    select: { detailReason: true },
    take: 200,
  });
  const allowedReasons = new Set(["cap_lifetime", "cap_day", "cap_week", "cap_cooldown", "dismissed", "global_cap", "ranked_out"]);
  check(
    "P: every ELIGIBLE row carries a cap/ranking detailReason",
    aEligible.length >= 1 && aEligible.every((r) => r.detailReason && allowedReasons.has(r.detailReason)),
    JSON.stringify(aEligible.slice(0, 5))
  );

  // ---------- Q. concurrency: caps hold under parallel serves (audit §2) ----------
  const concOffer = await admin("POST", "/api/admin/growth/offers", {
    slug: `e2e-concurrent-${stamp}`,
    type: "FEATURE_DISCOVERY",
    titleEn: "Concurrency probe", titleFa: "کاوش هم‌زمانی",
    placements: ["dashboard"],
    status: "ACTIVE",
    frequencyJson: { perDay: 1, perWeek: 5, cooldownHours: 0, dismissDays: 7 },
  });
  check("Q: concurrency offer created", concOffer.status === 201);
  const PARALLEL = 6;
  const parallelResults = await Promise.all(
    Array.from({ length: PARALLEL }, () => A("GET", "/api/growth/offers?placement=dashboard&limit=8"))
  );
  const servedCount = parallelResults.filter(
    (r) => r.status === 200 && r.json.offers.some((o) => o.slug === `e2e-concurrent-${stamp}`)
  ).length;
  check("Q: exactly ONE of 6 parallel serves delivers the capped offer", servedCount === 1, String(servedCount));
  const servedRows = await pdb.growthEvent.count({
    where: { customerId: aUser.id, offerId: concOffer.json.offer.id, type: "SERVED" },
  });
  check("Q: exactly ONE SERVED row persisted for the capped offer", servedRows === 1, String(servedRows));

  // Parallel duplicate impressions on one eventId must dedupe via the unique index.
  const oneServed = parallelResults.find(
    (r) => r.status === 200 && r.json.offers.some((o) => o.slug === `e2e-concurrent-${stamp}`)
  );
  const concEventId = oneServed.json.offers.find((o) => o.slug === `e2e-concurrent-${stamp}`).eventId;
  await Promise.all(
    Array.from({ length: 8 }, () => A("POST", "/api/growth/events", { eventId: concEventId, type: "impression" }))
  );
  const impCount = await pdb.growthEvent.count({
    where: { servedEventId: concEventId, type: "IMPRESSION" },
  });
  check("Q: 8 parallel impression beacons collapse to ONE row (unique index)", impCount === 1, String(impCount));

  // ---------- R. attribution guards on recordConversion (audit §4) ----------
  const { recordConversion } = await import("../src/modules/growth/tracking.ts");
  const convOk = await recordConversion({
    customerId: aUser.id,
    offerId: ordOffer.json.offer.id,
    servedEventId: funnelOffer?.eventId,
    relatedOrderId: order.id,
    conversionValueMinor: 500n,
    currency: "USD",
  });
  check("R: conversion recorded for own served event", convOk.recorded === true, JSON.stringify(convOk));
  const convDup = await recordConversion({
    customerId: aUser.id,
    offerId: ordOffer.json.offer.id,
    servedEventId: funnelOffer?.eventId,
    relatedOrderId: order.id,
    conversionValueMinor: 500n,
    currency: "USD",
  });
  check("R: duplicate conversion for the same served event is idempotent", convDup.duplicate === true, JSON.stringify(convDup));
  let foreignErr = "";
  try {
    await recordConversion({ customerId: bUser.id, offerId: ordOffer.json.offer.id, servedEventId: funnelOffer?.eventId });
  } catch (e) {
    foreignErr = String(e.code ?? e.message);
  }
  check("R: foreign customer cannot attribute to someone else's served event", foreignErr === "GROWTH_EVENT_NOT_FOUND", foreignErr);
  let mismatchErr = "";
  try {
    await recordConversion({ customerId: aUser.id, offerId: concOffer.json.offer.id, servedEventId: funnelOffer?.eventId });
  } catch (e) {
    mismatchErr = String(e.code ?? e.message);
  }
  check("R: offer/servedEvent mismatch is rejected", mismatchErr === "GROWTH_EVENT_NOT_FOUND", mismatchErr);
  const convRows = await pdb.growthEvent.count({
    where: { servedEventId: funnelOffer?.eventId, type: "CONVERTED" },
  });
  check("R: exactly ONE CONVERTED row despite retries", convRows === 1, String(convRows));
  const analyticsAfter = await admin("GET", `/api/admin/growth/analytics?groupBy=offer&from=${new Date(Date.now() - 86_400_000).toISOString()}`);
  check("R: analytics exposes scanned/truncated scan transparency", Number.isFinite(analyticsAfter.json?.scanned) && typeof analyticsAfter.json?.truncated === "boolean", JSON.stringify({ scanned: analyticsAfter.json?.scanned, truncated: analyticsAfter.json?.truncated }));
  const convRow = analyticsAfter.json?.rows?.find((r) => r.key === ordOffer.json.offer.id);
  check("R: analytics counts exactly 1 conversion + 500 revenue", (convRow?.conversions ?? 0) === 1 && convRow?.revenueMinor === "500", JSON.stringify(convRow));

  // ---------- cleanup test rows ----------
  await pdb.growthOffer.updateMany({
    where: { slug: { startsWith: "e2e-" } },
    data: { status: "ARCHIVED" },
  });
  await pdb.growthEvent.deleteMany({ where: { type: "CONVERTED", relatedOrderId: { not: null, in: [order?.id ?? ""] } } });
  await pdb.invoice.deleteMany({ where: { invoiceNumber: `E2E-GROWTH-${stamp}` } });
  await pdb.order.deleteMany({ where: { orderNumber: `E2E-GROWTH-${stamp}` } });
  await pdb.catalogProduct.deleteMany({ where: { sku: { startsWith: "e2e.sku." } } });
  console.log(`\n${failed === 0 ? "ALL PASS" : `${failed} FAILURES`}`);
  process.exitCode = failed === 0 ? 0 : 1;
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    if (pdb) await pdb.$disconnect();
  });
