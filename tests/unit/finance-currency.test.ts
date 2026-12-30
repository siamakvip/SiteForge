// Finance money math (spec §7/§14): BigInt integer arithmetic, ISO-4217
// exponents, wire serialization, wallet spend-order allocation.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  minorUnits,
  assertCurrency,
  normalizeCurrency,
  fromDecimalString,
  toDecimalString,
  formatMoney,
  toProviderAmount,
  moneyToJson,
  moneyFromJson,
  allocateWalletSpend,
  isSupportedCurrency,
  CurrencyError,
} from "../../src/modules/finance/currency";

test("exponents: ISO-4217 table + IRR pragmatic whole-rial", () => {
  assert.equal(minorUnits("USD"), 2);
  assert.equal(minorUnits("usd"), 2);
  assert.equal(minorUnits("EUR"), 2);
  assert.equal(minorUnits("JPY"), 0);
  assert.equal(minorUnits("IRR"), 0);
  assert.equal(minorUnits("KWD"), 3);
  assert.throws(() => minorUnits("XXX"), CurrencyError);
  assert.equal(isSupportedCurrency("AED"), true);
  assert.equal(isSupportedCurrency("FOO"), false);
});

test("assertCurrency + normalizeCurrency uppercase", () => {
  assert.doesNotThrow(() => assertCurrency("usd"));
  assert.throws(() => assertCurrency("BTC"), CurrencyError);
  assert.equal(normalizeCurrency(" eur "), "EUR");
});

test("fromDecimalString: integer math only, no float drift", () => {
  assert.equal(fromDecimalString("12.34", "USD"), 1234n);
  assert.equal(fromDecimalString("0.1", "USD"), 10n); // 0.1*100 float would be 10.000000000000002
  assert.equal(fromDecimalString("19.99", "USD"), 1999n);
  assert.equal(fromDecimalString("-3.50", "USD"), -350n);
  assert.equal(fromDecimalString("500", "IRR"), 500n);
  assert.equal(fromDecimalString("1.234", "KWD"), 1234n);
  assert.throws(() => fromDecimalString("1.234", "USD"), /OVERPRECISE/); // never silently round
  assert.throws(() => fromDecimalString("12,34", "USD"), /MALFORMED/);
  assert.throws(() => fromDecimalString("abc", "USD"), /MALFORMED/);
});

test("toDecimalString + formatMoney roundtrip", () => {
  assert.equal(toDecimalString(1234n, "USD"), "12.34");
  assert.equal(toDecimalString(5n, "USD"), "0.05");
  assert.equal(toDecimalString(500n, "IRR"), "500");
  assert.equal(formatMoney(123456n, "USD"), "1,234.56 USD");
  assert.equal(formatMoney(-500n, "USD"), "-5.00 USD");
  assert.equal(toDecimalString(fromDecimalString("99999999.99", "USD"), "USD"), "99999999.99");
});

test("toProviderAmount: safe-integer guard (Stripe/Dodo want numbers)", () => {
  assert.equal(toProviderAmount(1234n), 1234);
  assert.throws(() => toProviderAmount(9007199254740993n), /NOT_SAFE_INTEGER/);
  assert.throws(() => toProviderAmount(-1n), /NOT_SAFE_INTEGER/);
});

test("money JSON wire format: string only", () => {
  assert.equal(moneyToJson(1234n), "1234");
  assert.equal(moneyFromJson("1234", "f"), 1234n);
  assert.equal(moneyFromJson(500, "f"), 500n); // safe integer numbers accepted
  assert.throws(() => moneyFromJson("12.5", "f"), /MONEY_FIELD_INVALID/);
  assert.throws(() => moneyFromJson("0x10", "f"), /MONEY_FIELD_INVALID/);
  assert.throws(() => moneyFromJson(Number.MAX_SAFE_INTEGER + 1, "f"), /MONEY_FIELD_INVALID/);
});

test("allocateWalletSpend: promo first, cash last; null on shortage", () => {
  const balances = { PROMO: 300n, REFUND: 200n, MANUAL: 100n, CASH: 500n };
  assert.deepEqual(allocateWalletSpend(balances, 400n), { PROMO: 300n, REFUND: 100n });
  assert.deepEqual(allocateWalletSpend(balances, 600n), { PROMO: 300n, REFUND: 200n, MANUAL: 100n });
  assert.deepEqual(allocateWalletSpend(balances, 1100n), { PROMO: 300n, REFUND: 200n, MANUAL: 100n, CASH: 500n });
  assert.equal(allocateWalletSpend(balances, 1101n), null);
  assert.equal(allocateWalletSpend({ CASH: 0n }, 1n), null);
  assert.deepEqual(allocateWalletSpend({ CASH: 50n }, 50n), { CASH: 50n });
  assert.deepEqual(allocateWalletSpend({}, 0n), {});
  assert.throws(() => allocateWalletSpend(balances, -1n), /NEGATIVE/);
});
