// Secret masking for the admin settings API (security hardening).
//
// The settings API used to echo `aiApiKey` / `smtpPass` back to the admin UI
// in cleartext. The UI hid them behind <input type="password">, but the raw
// values were still readable in devtools / network logs / XSS — a violation
// of the platform standard ("Secret در کد یا Frontend قرار نگیرد").
//
// Contract:
// - GET returns every secret as `sf-masked:<last-4>` (or null when unset).
// - PUT treats an unchanged masked value as "keep the stored secret".
// - PUT treats a non-masked non-empty value as a replacement, and an empty
//   value as a clear (for aiApiKey) / keep (for smtpPass, whose blank=keep
//   rule predates this hardening).

export const SECRET_MASK_PREFIX = "sf-masked:";

/** Mask a stored secret for client display. Null-safe. */
export function maskSecret(value: string | null | undefined): string | null {
  if (!value) return null;
  const tail = value.length > 4 ? value.slice(-4) : "\u2022\u2022\u2022\u2022";
  return `${SECRET_MASK_PREFIX}${tail}`;
}

/** True when the client echoed the masked form back (i.e. unchanged). */
export function isMaskedSecret(value: string | null | undefined): boolean {
  return typeof value === "string" && value.startsWith(SECRET_MASK_PREFIX);
}

/** Resolve a client-sent secret against the stored one.
 *  - masked echo      → keep stored value
 *  - non-empty plain  → store the new value (trimmed)
 *  - empty/null       → `clearTo` (null for aiApiKey, stored for smtpPass)
 */
export function resolveSecretUpdate(
  incoming: string | null | undefined,
  stored: string | null | undefined,
  clearTo: string | null,
): string | null {
  if (incoming && incoming.trim()) {
    if (isMaskedSecret(incoming)) return stored ?? null;
    return incoming.trim();
  }
  return clearTo;
}

/** GET view of a settings row: secrets masked, everything else verbatim. */
export function redactSettingsForClient<
  S extends { aiApiKey: string | null; smtpPass: string | null },
>(s: S): Omit<S, "aiApiKey" | "smtpPass"> & { aiApiKey: string | null; smtpPass: string | null } {
  return { ...s, aiApiKey: maskSecret(s.aiApiKey), smtpPass: maskSecret(s.smtpPass) };
}
