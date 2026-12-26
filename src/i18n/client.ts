// Client-side t() helper. Client components receive the current locale as a
// prop (from a server parent) and resolve keys against the same dictionaries.

import { en, statusKey, subKey, type TranslationKey } from "./en";
import { fa } from "./fa";
import { interpolate } from "./interpolate";

function dictOf(locale: string) {
  return locale === "fa" ? fa : en;
}

/** Plain translation — the long-standing contract every component already uses. */
export function makeT(locale: string) {
  const dict = dictOf(locale);
  return (key: TranslationKey) => dict[key] ?? en[key] ?? key;
}

/**
 * Interpolating variant (roadmap V7): `tf(key, { n: 3 })` fills `{n}`
 * placeholders in the dictionary template. Kept separate from makeT so the
 * 20+ existing `const t = makeT(locale)` call sites stay untouched.
 */
export function makeTf(locale: string) {
  const dict = dictOf(locale);
  return (key: TranslationKey, params: Record<string, string | number>) =>
    interpolate(dict[key] ?? en[key] ?? key, params);
}

export { statusKey, subKey };
export type { TranslationKey };
