// Client-side t() helper. Client components receive the current locale as a
// prop (from a server parent) and resolve keys against the same dictionaries.

import { en, statusKey, subKey, type TranslationKey } from "./en";
import { fa } from "./fa";

export function makeT(locale: string) {
  const dict = locale === "fa" ? fa : en;
  return (key: TranslationKey) => dict[key] ?? en[key] ?? key;
}

export { statusKey, subKey };
export type { TranslationKey };
