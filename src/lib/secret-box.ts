// AES-256-GCM secret box for provider credentials (spec §6/§14: credentials
// are encrypted at rest, never rendered to the client, never logged).
//
// Format: v1:<iv-b64>:<ciphertext-b64>:<tag-b64>
// Key: FINANCE_ENCRYPTION_KEY (32-byte hex or base64, or a passphrase —
// stretched via scrypt). Falls back to deriving from AUTH_SECRET when
// FINANCE_ENCRYPTION_KEY is absent (single-tenant deployments) so the feature
// works out of the box; production should set the dedicated key.

import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  scryptSync,
} from "node:crypto";

let cachedKey: Buffer | null = null;

function encryptionKey(): Buffer {
  if (cachedKey) return cachedKey;
  const raw = (process.env.FINANCE_ENCRYPTION_KEY ?? "").trim();
  let key: Buffer;
  if (raw) {
    if (/^[0-9a-fA-F]{64}$/.test(raw)) {
      key = Buffer.from(raw, "hex");
    } else {
      try {
        key = Buffer.from(raw, "base64");
      } catch {
        key = Buffer.alloc(0);
      }
      if (key.length !== 32) key = scryptSync(raw, "siteforge-finance-v1", 32);
    }
  } else {
    const auth = (process.env.AUTH_SECRET ?? "").trim();
    if (!auth) throw new Error("FIN_ENCRYPTION_KEY_MISSING");
    key = scryptSync(auth, "siteforge-finance-v1", 32);
  }
  if (key.length !== 32) throw new Error("FIN_ENCRYPTION_KEY_MISSING");
  cachedKey = key;
  return key;
}

export function encryptSecret(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ct = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString("base64")}:${ct.toString("base64")}:${tag.toString("base64")}`;
}

export function decryptSecret(blob: string): string {
  const parts = blob.split(":");
  if (parts.length !== 4 || parts[0] !== "v1") throw new Error("FIN_SECRET_BLOB_INVALID");
  const iv = Buffer.from(parts[1], "base64");
  const ct = Buffer.from(parts[2], "base64");
  const tag = Buffer.from(parts[3], "base64");
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ct), decipher.final()]).toString("utf8");
}

export function encryptJson(value: unknown): string {
  return encryptSecret(JSON.stringify(value ?? {}));
}

export function decryptJson<T = Record<string, string>>(blob: string): T {
  return JSON.parse(decryptSecret(blob)) as T;
}

/**
 * Masked preview for admin UIs — shows ONLY the last 4 chars. Never returns
 * the secret itself.
 */
export function maskSecret(value: string | undefined | null): string | null {
  if (!value) return null;
  if (value.length <= 4) return "••••";
  return `••••••••${value.slice(-4)}`;
}
