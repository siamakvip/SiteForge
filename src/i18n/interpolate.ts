// Shared `{name}` template interpolation for both i18n resolvers (server and
// client). Kept dependency-free so unit tests can import it without pulling
// in next/headers or the dictionaries.

/**
 * Interpolate `{name}` placeholders in a dictionary template. Unknown
 * placeholders survive verbatim (a typo degrades to the raw template, never
 * to an empty string), and values are stringified numbers-safe.
 */
export function interpolate(template: string, params: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : match
  );
}
