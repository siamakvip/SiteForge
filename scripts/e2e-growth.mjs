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
    essentialReason: "e2e: consent-bypass control probe",
    status: "ACTIVE",
  });
  check("G: essential offer created", essentialOffer.status === 201, JSON.stringify(essentialOffer.json));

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
    essentialReason: "e2e: essential notices must reach past-due customers",
    status: "ACTIVE",
  });
  check("M: essential offer for debtor created", debtorEssential.status === 201, JSON.stringify(debtorEssential.json));
  // Essential control (0.18.0): a MARKETING offer can no longer ride the bypass.
  const marketingEssential = await admin("POST", "/api/admin/growth/offers", {
    slug: `e2e-marketing-essential-${stamp}`,
    type: "UPSELL",
    titleEn: "Marketing as essential", titleFa: "بازاریابی ضروری",
    placements: ["dashboard"],
    essential: true,
    essentialReason: "bypass attempt",
    status: "ACTIVE",
  });
  check("M: marketing offer marked essential is REJECTED", marketingEssential.status === 400, JSON.stringify(marketingEssential.json));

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

  // ---------- S. attribution + discount → conversion → refund (0.18.0) ----------
  // The full Growth↔Finance bridge over REAL HTTP: claim at order creation,
  // idempotent conversion on settlement, revert on full refund, per-customer
  // promo caps, event reuse / foreign / mismatch guards, recovery sweep.
  // Customer B is the primary actor here — customer A is already at the
  // global daily cap (12 distinct marketing offers) from sections C–Q, which
  // is exactly the enforced behavior.
  const attrSku = `e2e.attr.${stamp}`;
  const mismatchSku = `e2e.attr2.${stamp}`;
  const attrProduct = await pdb.catalogProduct.create({
    data: { sku: attrSku, name: "E2E attributed product", category: "ai-credit", saleType: "ONE_TIME" },
  });
  const mismatchProduct = await pdb.catalogProduct.create({
    data: { sku: mismatchSku, name: "E2E mismatch product", category: "ssl", saleType: "ONE_TIME" },
  });
  await pdb.catalogPrice.createMany({
    data: [
      { productId: attrProduct.id, currency: "USD", unitAmountMinor: 1000n, active: true },
      { productId: mismatchProduct.id, currency: "USD", unitAmountMinor: 500n, active: true },
    ],
  });

  const promo = await admin("POST", "/api/admin/growth/promotions", {
    slug: `e2e-promo-${stamp}`,
    nameEn: "E2E promo", nameFa: "پروموی تست",
    discountType: "percent", percentBps: 2000,
    minOrderSubtotalMinor: "100",
    code: `e2e${stamp}`,
    status: "ACTIVE",
  });
  check("S: promotion created ACTIVE", promo.status === 201 && promo.json.promotion.status === "ACTIVE", JSON.stringify(promo.json));
  const promoId = promo.json.promotion.id;
  const badPromo = await admin("POST", "/api/admin/growth/promotions", {
    slug: `e2e-promo-bad-${stamp}`, nameEn: "x", nameFa: "x",
    discountType: "percent", percentBps: 20000,
  });
  check("S: promotion with >100% percent refused", badPromo.status === 400, JSON.stringify(badPromo.json));
  const nonAdminPromo = await A("POST", "/api/admin/growth/promotions", {
    slug: `e2e-promo-hax-${stamp}`, nameEn: "x", nameFa: "x", discountType: "percent", percentBps: 100,
  });
  check("S: non-admin cannot create promotions", nonAdminPromo.status === 403, nonAdminPromo.status);

  const attrOffer = await admin("POST", "/api/admin/growth/offers", {
    slug: `e2e-attr-${stamp}`,
    type: "UPSELL",
    titleEn: "Attributed", titleFa: "منتسب",
    placements: ["profile_billing"],
    productKind: "catalog",
    productSku: attrSku,
    ctaEn: "Buy now", ctaFa: "خرید",
    ctaHref: "/dashboard/billing",
    // repurchasable ON PURPOSE: section S re-purchases the same SKU several
    // times (settle → refund → settle again); without it the ownership gate
    // (correctly) stops serving the offer after the first purchase.
    repurchasable: true,
    status: "ACTIVE",
    frequencyJson: { perDay: 50, perWeek: 100, cooldownHours: 0, dismissDays: 1 },
  });
  check("S: attributed offer created", attrOffer.status === 201, JSON.stringify(attrOffer.json));
  const attrServe = await B("GET", "/api/growth/offers?placement=profile_billing&limit=8");
  const attrServed = attrServe.json.offers.find((o) => o.slug === `e2e-attr-${stamp}`);
  check("S: attributed offer served (fresh-capped customer) with growth param", Boolean(attrServed) && attrServed.cta.href.includes("growth="), JSON.stringify(attrServe.json.offers.map((o) => o.slug)));
  const attrEventId = attrServed.eventId;

  // 1. Order WITH attribution + discount → both applied, snapshot frozen.
  const ord1 = await B("POST", "/api/billing/v2/orders", {
    items: [{ sku: attrSku, quantity: 1 }],
    idempotencyKey: `e2e-attr-${stamp}-1`,
    growthEventId: attrEventId,
    discountCode: ` e2e${stamp} `, // client sends a RAW string — server normalizes
  });
  check("S: order with attribution + discount created", ord1.status === 200, JSON.stringify(ord1.json));
  check("S: attribution applied", ord1.json?.attribution?.applied === true, JSON.stringify(ord1.json?.attribution));
  check("S: discount applied (20% of 1000 = 200)", ord1.json?.discount?.discountMinor === "200", JSON.stringify(ord1.json?.discount));
  const ord1Id = ord1.json.id;
  const ord1Row = await pdb.order.findUnique({ where: { id: ord1Id }, select: { discountMinor: true, totalMinor: true, subtotalMinor: true } });
  const big = (o) => JSON.stringify(o, (_k, v) => (typeof v === "bigint" ? v.toString() : v));
  check("S: order snapshot frozen (subtotal 1000 / discount 200 / total 800)", ord1Row.subtotalMinor === 1000n && ord1Row.discountMinor === 200n && ord1Row.totalMinor === 800n, big(ord1Row));
  const redemption1 = await pdb.growthPromotionRedemption.findFirst({ where: { promotionId: promoId, orderId: ord1Id }, select: { status: true, discountMinor: true } });
  check("S: redemption row APPLIED with the discount copy", redemption1?.status === "APPLIED" && redemption1.discountMinor === 200n, big(redemption1));

  // Idempotent replay: same idempotencyKey returns the SAME order (no double redemption).
  const ord1Replay = await B("POST", "/api/billing/v2/orders", {
    items: [{ sku: attrSku, quantity: 1 }],
    idempotencyKey: `e2e-attr-${stamp}-1`,
    growthEventId: attrEventId,
    discountCode: `e2e${stamp}`,
  });
  check("S: order replay returns the same order id", ord1Replay.status === 200 && ord1Replay.json.id === ord1Id, JSON.stringify({ a: ord1Replay.json?.id, b: ord1Id }));

  // 2. Foreign event: customer A uses B's eventId → order OK, attribution dropped.
  const foreignOrd = await A("POST", "/api/billing/v2/orders", {
    items: [{ sku: attrSku, quantity: 1 }],
    idempotencyKey: `e2e-attr-${stamp}-f`,
    growthEventId: attrEventId,
  });
  check("S: foreign order still created (attribution never blocks purchase)", foreignOrd.status === 200, JSON.stringify(foreignOrd.json));
  check("S: foreign attribution rejected (event_not_found)", foreignOrd.json?.attribution?.applied === false && foreignOrd.json?.attribution?.reason === "event_not_found", JSON.stringify(foreignOrd.json?.attribution));

  // 3. Event reuse on a different order → event_consumed (one conversion per event).
  const reuseOrd = await B("POST", "/api/billing/v2/orders", {
    items: [{ sku: attrSku, quantity: 1 }],
    idempotencyKey: `e2e-attr-${stamp}-2`,
    growthEventId: attrEventId,
  });
  check("S: event reuse rejected (event_consumed)", reuseOrd.json?.attribution?.applied === false && reuseOrd.json?.attribution?.reason === "event_consumed", JSON.stringify(reuseOrd.json?.attribution));

  // 4. Product mismatch: a fresh event claimed for an order of ANOTHER product.
  const attrServe2 = await B("GET", "/api/growth/offers?placement=profile_billing&limit=8");
  const attrServed2 = attrServe2.json.offers.find((o) => o.slug === `e2e-attr-${stamp}`);
  check("S: second serve produces a fresh event", Boolean(attrServed2) && attrServed2.eventId !== attrEventId, JSON.stringify({ id: attrServed2?.eventId }));
  const mismatchOrd = await B("POST", "/api/billing/v2/orders", {
    items: [{ sku: mismatchSku, quantity: 1 }],
    idempotencyKey: `e2e-attr-${stamp}-m`,
    growthEventId: attrServed2.eventId,
  });
  check("S: product mismatch rejected (order content ≠ offer product)", mismatchOrd.json?.attribution?.applied === false && mismatchOrd.json?.attribution?.reason === "product_mismatch", JSON.stringify(mismatchOrd.json?.attribution));

  // 5. Per-customer cap: cap the promotion to 1/customer → second redemption refused (order NOT created).
  const capPromo = await admin("PATCH", `/api/admin/growth/promotions/${promoId}`, { maxRedemptionsPerCustomer: 1 });
  check("S: promo cap updated", capPromo.status === 200 && capPromo.json.promotion.maxRedemptionsPerCustomer === 1, JSON.stringify(capPromo.json));
  const cappedOrder = await B("POST", "/api/billing/v2/orders", {
    items: [{ sku: attrSku, quantity: 1 }],
    idempotencyKey: `e2e-attr-${stamp}-c`,
    discountCode: `e2e${stamp}`,
  });
  check("S: per-customer cap refuses the second redemption (400)", cappedOrder.status === 400 && cappedOrder.json?.code === "GROWTH_PROMO_CODE_INVALID", JSON.stringify(cappedOrder.json));
  const redemptionsForA = await pdb.growthPromotionRedemption.count({ where: { promotionId: promoId, userId: bUser.id, status: "APPLIED" } });
  check("S: still exactly one APPLIED redemption for A", redemptionsForA === 1, String(redemptionsForA));
  const uncapPromo = await admin("PATCH", `/api/admin/growth/promotions/${promoId}`, { maxRedemptionsPerCustomer: null });
  check("S: promo cap lifted again", uncapPromo.status === 200, JSON.stringify(uncapPromo.json));

  // 6. Settle ord1 via the mock provider → conversion finalizes exactly once.
  const checkout1 = await B("POST", `/api/billing/v2/orders/${ord1Id}/checkout`, { method: "provider", providerKey: "mock" });
  check("S: mock checkout started", checkout1.status === 200 && checkout1.json?.mode === "redirect", JSON.stringify(checkout1.json));
  const payRes = await fetch(`${BASE}/api/billing/v2/mock`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ tx: checkout1.json.txId, decision: "pay" }).toString(),
    redirect: "manual",
  });
  check("S: mock payment confirmed", payRes.status === 303, String(payRes.status));
  const attr1 = await pdb.growthAttribution.findUnique({ where: { servedEventId: attrEventId }, select: { status: true, valueMinor: true, currency: true } });
  check("S: attribution ATTRIBUTED with the settled value", attr1?.status === "ATTRIBUTED" && attr1.valueMinor === 800n && attr1.currency === "USD", big(attr1));
  const conv1 = await pdb.growthEvent.count({ where: { servedEventId: attrEventId, type: "CONVERTED" } });
  check("S: exactly ONE conversion event", conv1 === 1, String(conv1));
  // Re-finalize (duplicate webhook-style replay) → still one conversion.
  const { finalizeAttribution } = await import("../src/modules/growth/attribution.ts");
  const refinalize = await finalizeAttribution({ orderType: "finance_order", orderId: ord1Id, valueMinor: 800n, currency: "USD" });
  const conv1b = await pdb.growthEvent.count({ where: { servedEventId: attrEventId, type: "CONVERTED" } });
  check("S: re-finalize is idempotent (duplicate, still ONE conversion)", refinalize.finalized === true && refinalize.duplicate === true && conv1b === 1, JSON.stringify(refinalize));

  // 7. Full refund → conversion REVERTED and excluded from analytics revenue.
  const refund1 = await admin("POST", "/api/admin/finance/refunds", {
    txId: checkout1.json.txId,
    destination: "WALLET",
    reason: "e2e: attribution revert",
  });
  check("S: admin full refund succeeded", refund1.status === 200 && refund1.json?.status === "SUCCEEDED", JSON.stringify(refund1.json));
  const attr1b = await pdb.growthAttribution.findUnique({ where: { servedEventId: attrEventId }, select: { status: true, detailReason: true } });
  check("S: attribution REVERTED after full refund", attr1b?.status === "REVERTED" && attr1b.detailReason === "full_refund", big(attr1b));
  const revertedEvent = await pdb.growthEvent.findFirst({ where: { servedEventId: attrEventId, type: "CONVERTED" }, select: { detailReason: true } });
  check("S: funnel row marked reverted:<reason> (analytics exclusion marker)", (revertedEvent?.detailReason ?? "").startsWith("reverted:"), big(revertedEvent));
  const analyticsS = await admin("GET", `/api/admin/growth/analytics?groupBy=offer&from=${new Date(Date.now() - 86_400_000).toISOString()}`);
  const convRowS = analyticsS.json?.rows?.find((r) => r.key === attrOffer.json.offer.id);
  check("S: reverted conversion EXCLUDED from analytics conversions", Number(convRowS?.conversions ?? 0) === 0, JSON.stringify(convRowS));

  // 8. Recovery sweep: a PAID order whose finalize write failed (simulated by
  // flipping the attribution back to PENDING + deleting the funnel row) is
  // re-registered by the reclaim sweep. NOTE: the refunded order above must
  // stay PENDING/reverted — the sweeper correctly ignores REFUNDED orders.
  const attrServe4 = await B("GET", "/api/growth/offers?placement=profile_billing&limit=8");
  const attrServed4 = attrServe4.json.offers.find((o) => o.slug === `e2e-attr-${stamp}`);
  const ord4 = await B("POST", "/api/billing/v2/orders", {
    items: [{ sku: attrSku, quantity: 1 }],
    idempotencyKey: `e2e-attr-${stamp}-8`,
    growthEventId: attrServed4.eventId,
  });
  check("S: recovery order claimed its event", ord4.json?.attribution?.applied === true, JSON.stringify(ord4.json?.attribution));
  const checkout4 = await B("POST", `/api/billing/v2/orders/${ord4.json.id}/checkout`, { method: "provider", providerKey: "mock" });
  const pay4 = await fetch(`${BASE}/api/billing/v2/mock`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ tx: checkout4.json.txId, decision: "pay" }).toString(),
    redirect: "manual",
  });
  check("S: recovery order paid", pay4.status === 303, String(pay4.status));
  // Simulate the finalize write failing after settlement:
  await pdb.growthAttribution.update({ where: { servedEventId: attrServed4.eventId }, data: { status: "PENDING", attributedAt: null } });
  await pdb.growthEvent.deleteMany({ where: { servedEventId: attrServed4.eventId, type: "CONVERTED" } });
  const reclaimRes = await admin("POST", "/api/admin/growth/attributions/reclaim", { scope: 100 });
  check("S: reclaim sweep ran", reclaimRes.status === 200, JSON.stringify(reclaimRes.json));
  const attr1c = await pdb.growthAttribution.findUnique({ where: { servedEventId: attrServed4.eventId }, select: { status: true } });
  const conv1c = await pdb.growthEvent.count({ where: { servedEventId: attrServed4.eventId, type: "CONVERTED" } });
  check("S: reclaim re-registered the conversion (recoverable mechanism)", attr1c?.status === "ATTRIBUTED" && conv1c === 1, JSON.stringify({ status: attr1c?.status, conv: conv1c }));

  // 9. Cancel releases the PENDING claim — the event stays claimable.
  const attrServe3 = await B("GET", "/api/growth/offers?placement=profile_billing&limit=8");
  const attrServed3 = attrServe3.json.offers.find((o) => o.slug === `e2e-attr-${stamp}`);
  const ord3 = await B("POST", "/api/billing/v2/orders", {
    items: [{ sku: attrSku, quantity: 1 }],
    idempotencyKey: `e2e-attr-${stamp}-9`,
    growthEventId: attrServed3.eventId,
  });
  check("S: third order claimed its fresh event", ord3.json?.attribution?.applied === true, JSON.stringify(ord3.json?.attribution));
  const cancel3 = await B("POST", `/api/billing/v2/orders/${ord3.json.id}/cancel`);
  check("S: order cancelled", cancel3.status === 200, JSON.stringify(cancel3.json));
  const claim3 = await pdb.growthAttribution.findUnique({ where: { servedEventId: attrServed3.eventId } });
  check("S: cancelled order RELEASED the claim (row deleted)", claim3 === null, JSON.stringify(claim3));
  const reclaim2 = await B("POST", "/api/billing/v2/orders", {
    items: [{ sku: attrSku, quantity: 1 }],
    idempotencyKey: `e2e-attr-${stamp}-9b`,
    growthEventId: attrServed3.eventId,
  });
  check("S: released event is claimable by a NEW order", reclaim2.json?.attribution?.applied === true, JSON.stringify(reclaim2.json?.attribution));

  // ---------- cleanup test rows ----------
  await pdb.growthPromotionRedemption.deleteMany({ where: { promotionId: promoId } });
  await pdb.growthPromotion.deleteMany({ where: { id: promoId } });
  await pdb.growthAttribution.deleteMany({ where: { orderType: "finance_order", orderId: { in: [ord1Id, reclaim2.json?.id ?? "", ord4?.json?.id ?? ""].filter(Boolean) } } });
  await pdb.growthEvent.deleteMany({ where: { servedEventId: { in: [attrEventId, attrServed2?.eventId ?? "", attrServed3?.eventId ?? "", attrServed4?.eventId ?? ""].filter(Boolean) } } });
  await pdb.invoice.deleteMany({ where: { order: { id: { in: [ord1Id, reclaim2.json?.id ?? "", ord4?.json?.id ?? ""].filter(Boolean) } } } });
  await pdb.paymentEvent.deleteMany({ where: { txId: { in: [checkout1.json?.txId ?? "", checkout4?.json?.txId ?? ""].filter(Boolean) } } });
  await pdb.refundRecord.deleteMany({ where: { txId: { in: [checkout1.json?.txId ?? "", checkout4?.json?.txId ?? ""].filter(Boolean) } } });
  await pdb.billingEvent.deleteMany({ where: { orderId: { in: [ord1Id, reclaim2.json?.id ?? "", ord4?.json?.id ?? ""].filter(Boolean) } } });
  await pdb.paymentTransaction.deleteMany({ where: { orderId: { in: [ord1Id, reclaim2.json?.id ?? "", ord4?.json?.id ?? ""].filter(Boolean) } } });
  await pdb.order.deleteMany({ where: { id: { in: [ord1Id, reclaim2.json?.id ?? "", ord4?.json?.id ?? ""].filter(Boolean) } } });
  await pdb.catalogPrice.deleteMany({ where: { productId: { in: [attrProduct.id, mismatchProduct.id] } } });
  await pdb.catalogProduct.deleteMany({ where: { sku: { in: [attrSku, mismatchSku] } } });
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
