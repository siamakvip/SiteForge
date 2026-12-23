// Openverse stock provider — https://api.openverse.org/v1/
// Openly-licensed images (CC / public domain) from Flickr, Wikimedia, museums…
// Works WITHOUT an API key (anonymous quota is small — fine for a manual
// search now and then). With free OAuth2 client credentials (instant,
// self-service registration) limits rise enough for real builds, so we
// support both modes: credentials present → Bearer token, else anonymous.

import { MediaProviderError, type StockImage, type StockProvider } from "../types";

const API_BASE = "https://api.openverse.org/v1";
const USER_AGENT = "SiteForge/1.0 (website builder; asset sourcing)";
const ALLOWED_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp"]);

export type OpenverseCredentials = { clientId: string; clientSecret: string } | null;

// --- OAuth2 client-credentials token (cached in-process until expiry) ---

type CachedToken = { token: string; expiresAt: number };
const tokenCache = new Map<string, CachedToken>();

async function getAccessToken(creds: NonNullable<OpenverseCredentials>): Promise<string> {
  const cached = tokenCache.get(creds.clientId);
  if (cached && cached.expiresAt > Date.now() + 60_000) return cached.token;

  const basic = Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString("base64");
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/auth_tokens/token/`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${basic}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
  } catch (e) {
    throw new MediaProviderError("openverse", `token request failed: ${String(e)}`);
  }
  if (!res.ok) {
    throw new MediaProviderError("openverse", `token request HTTP ${res.status} — check client id/secret`, res.status);
  }
  const data = (await res.json().catch(() => null)) as { access_token?: string; expires_in?: number } | null;
  if (!data?.access_token) throw new MediaProviderError("openverse", "token response has no access_token");

  const expiresInSec = data.expires_in ?? 3600;
  tokenCache.set(creds.clientId, {
    token: data.access_token,
    expiresAt: Date.now() + expiresInSec * 1000,
  });
  return data.access_token;
}

// --- Search ---

type OpenverseTag = { name?: string | null; accuracy?: number | null };

type OpenverseImage = {
  id?: string;
  title?: string | null;
  url?: string | null;
  thumbnail?: string | null;
  creator?: string | null;
  foreign_landing_url?: string | null;
  license?: string | null;
  license_version?: string | null;
  license_url?: string | null;
  attribution?: string | null;
  filetype?: string | null;
  width?: number | null;
  height?: number | null;
  tags?: OpenverseTag[] | null;
};

const LICENSE_NAMES: Record<string, string> = {
  cc0: "CC0 1.0",
  pdm: "Public Domain Mark",
  by: "CC BY",
  "by-sa": "CC BY-SA",
};

export const openverseProvider: StockProvider = {
  id: "openverse",
  label: "Openverse",
  available: () => true, // keyless — always available

  async search(options, settings) {
    const creds: OpenverseCredentials =
      settings.openverseClientId && settings.openverseClientSecret
        ? { clientId: settings.openverseClientId, clientSecret: settings.openverseClientSecret }
        : null;

    const headers: Record<string, string> = {
      "User-Agent": USER_AGENT,
      Accept: "application/json",
    };
    if (creds) headers.Authorization = `Bearer ${await getAccessToken(creds)}`;

    const count = Math.min(Math.max(options.count ?? 8, 1), 20);
    const params = new URLSearchParams({
      q: options.query,
      page_size: String(count),
      license_type: "commercial", // only licenses that allow commercial use
      mature: options.safe === false ? "true" : "false",
    });

    let res: Response;
    try {
      res = await fetch(`${API_BASE}/images/?${params}`, {
        headers,
        signal: AbortSignal.timeout(15_000),
        cache: "no-store",
      });
    } catch (e) {
      throw new MediaProviderError("openverse", `request failed: ${String(e)}`);
    }
    if (!res.ok) {
      const hint =
        res.status === 429 && !creds
          ? " — anonymous quota exhausted; register free credentials in admin settings"
          : "";
      throw new MediaProviderError("openverse", `HTTP ${res.status}${hint}`, res.status);
    }

    const data = (await res.json().catch(() => null)) as { results?: OpenverseImage[] } | null;
    if (!data?.results) throw new MediaProviderError("openverse", "unexpected response shape");

    const images: StockImage[] = [];
    for (const r of data.results) {
      if (!r.id || !r.url) continue;
      const ext = (r.filetype ?? r.url.split(".").pop() ?? "").toLowerCase();
      if (!ALLOWED_EXTENSIONS.has(ext === "jpeg" ? "jpg" : ext)) continue;

      const licenseCode = (r.license ?? "").toLowerCase() || null;
      const licenseName = licenseCode
        ? LICENSE_NAMES[licenseCode] ?? `CC ${licenseCode.toUpperCase()}`
        : null;
      const version = r.license_version ? ` ${r.license_version}` : "";
      const attribution =
        r.attribution ??
        (r.creator
          ? `${r.title ?? "Untitled"} by ${r.creator}${licenseName ? ` — ${licenseName}${version}` : ""}`
          : null);

      images.push({
        provider: "openverse",
        remoteId: r.id,
        originUrl: r.url,
        thumbUrl: r.thumbnail ?? r.url,
        title: r.title || null,
        altText: r.title || null,
        photographer: r.creator || null,
        license: licenseCode,
        licenseUrl: r.license_url ?? (licenseCode ? `https://creativecommons.org/licenses/${licenseCode}/` : null),
        attribution,
        width: typeof r.width === "number" ? r.width : null,
        height: typeof r.height === "number" ? r.height : null,
        tags: (r.tags ?? []).map((t) => (t.name ?? "").trim()).filter(Boolean).slice(0, 8),
        sourcePageUrl: r.foreign_landing_url ?? null,
      });
    }
    return images;
  },
};
