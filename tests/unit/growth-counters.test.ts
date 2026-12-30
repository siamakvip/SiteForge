// Counter assembly (audit §2) — SERVED rows act as cap reservations so parallel
// tabs/devices can never push frequency caps past their limits, and async
// impression beacons can only confirm a reservation, never exceed it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { assembleOfferCounters } from "../../src/modules/growth/counters";

const emptyInput = () => ({
  states: [],
  imp24h: [],
  imp7d: [],
  served24h: [],
  served7d: [],
  servedAllTime: [],
});

test("state-only counters pass through", () => {
  const m = assembleOfferCounters({
    ...emptyInput(),
    states: [{
      offerId: "o1", impressions: 3,
      lastImpressionAt: new Date("2026-12-30T10:00:00Z"),
      lastDismissAt: null, dismissedUntil: null,
    }],
  });
  assert.equal(m.get("o1")?.lifetimeImpressions, 3);
  assert.equal(m.get("o1")?.impressions24h, 0);
});

test("SERVED reservation raises lifetime beyond landed impressions", () => {
  const m = assembleOfferCounters({
    ...emptyInput(),
    states: [{ offerId: "o1", impressions: 1, lastImpressionAt: null, lastDismissAt: null, dismissedUntil: null }],
    servedAllTime: [{ offerId: "o1", n: 4, lastServedAt: new Date("2026-12-31T09:00:00Z") }],
  });
  // 4 serves happened, only 1 beacon landed — the reservation wins so the
  // lifetime cap (e.g. 4) is enforced on the 5th serve, not the 9th.
  assert.equal(m.get("o1")?.lifetimeImpressions, 4);
});

test("window caps take the max of impressions and served reservations", () => {
  const m = assembleOfferCounters({
    ...emptyInput(),
    states: [{ offerId: "o1", impressions: 1, lastImpressionAt: null, lastDismissAt: null, dismissedUntil: null }],
    imp24h: [{ offerId: "o1", n: 1 }],
    served24h: [{ offerId: "o1", n: 2 }],
    imp7d: [{ offerId: "o1", n: 3 }],
    served7d: [{ offerId: "o1", n: 2 }],
  });
  assert.equal(m.get("o1")?.impressions24h, 2);
  assert.equal(m.get("o1")?.impressions7d, 3);
});

test("lastServedAt raises the cooldown floor even without beacons", () => {
  const lastServed = new Date("2026-12-31T09:00:00Z");
  const m = assembleOfferCounters({
    ...emptyInput(),
    states: [{ offerId: "o1", impressions: 0, lastImpressionAt: new Date("2026-12-28T10:00:00Z"), lastDismissAt: null, dismissedUntil: null }],
    servedAllTime: [{ offerId: "o1", n: 1, lastServedAt: lastServed }],
  });
  assert.equal(m.get("o1")?.lastImpressionAt?.getTime(), lastServed.getTime());
});

test("served-only offers (no state row yet) still appear with reservations", () => {
  const m = assembleOfferCounters({
    ...emptyInput(),
    servedAllTime: [{ offerId: "o2", n: 2, lastServedAt: new Date("2026-12-31T09:00:00Z") }],
    served24h: [{ offerId: "o2", n: 2 }],
  });
  assert.equal(m.get("o2")?.lifetimeImpressions, 2);
  assert.equal(m.get("o2")?.impressions24h, 2);
});

test("dismissal state survives the merge", () => {
  const until = new Date("2027-01-07T00:00:00Z");
  const m = assembleOfferCounters({
    ...emptyInput(),
    states: [{ offerId: "o1", impressions: 0, lastImpressionAt: null, lastDismissAt: new Date("2026-12-31T08:00:00Z"), dismissedUntil: until }],
  });
  const c = m.get("o1");
  assert.equal(c?.dismissedUntil?.getTime(), until.getTime());
  assert.equal(c?.dismissedBefore, true);
});
