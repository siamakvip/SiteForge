// Pixabay stock provider — https://pixabay.com/api/docs/
// Free API key (still being issued, unlike Pexels), 100 requests / 60 seconds.
// Content is under the Pixabay Content License — attribution not required,
// but we still store the photographer for nicer sites.

import { MediaProviderError, type StockImage, type StockProvider } from "../types";

const API_BASE = "https://pixabay.com/api/";

type PixabayHit = {
  id?: number;
  pageURL?: string;
  tags?: string;
  previewURL?: string;
  webformatURL?: string;
  webformatWidth?: number;
  webformatHeight?: number;
  largeImageURL?: string;
  imageWidth?: number;
  imageHeight?: number;
  user?: string;
};

type PixabayResponse = { total?: number; totalHits?: number; hits?: PixabayHit[] };

export const pixabayProvider: StockProvider = {
  id: "pixabay",
  label: "Pixabay",
  available: (settings) => Boolean(settings.pixabayApiKey),

  async search(options, settings) {
    const key = settings.pixabayApiKey;
    if (!key) throw new MediaProviderError("pixabay", "no API key configured");

    const count = Math.min(Math.max(options.count ?? 8, 3), 100); // Pixabay min per_page is 3
    const params = new URLSearchParams({
      key,
      q: options.query,
      image_type: "photo",
      per_page: String(count),
      safesearch: options.safe === false ? "false" : "true",
      min_width: "800", // skip thumbnails — these images end up on real sites
    });

    let res: Response;
    try {
      res = await fetch(`${API_BASE}?${params}`, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(15_000),
        cache: "no-store",
      });
    } catch (e) {
      throw new MediaProviderError("pixabay", `request failed: ${String(e)}`);
    }
    if (!res.ok) {
      // 400 with "API key missing/invalid" is the usual failure mode
      throw new MediaProviderError("pixabay", `HTTP ${res.status}`, res.status);
    }

    const data = (await res.json().catch(() => null)) as PixabayResponse | null;
    if (!data?.hits) throw new MediaProviderError("pixabay", "unexpected response shape");

    return data.hits
      .filter((h) => h.id != null && (h.largeImageURL ?? h.webformatURL))
      .map((h) => ({
        provider: "pixabay" as const,
        remoteId: String(h.id),
        originUrl: h.largeImageURL ?? h.webformatURL!,
        thumbUrl: h.webformatURL ?? h.previewURL ?? h.largeImageURL!,
        title: null, // Pixabay has no titles, only tags
        altText: h.tags ?? null,
        photographer: h.user ?? null,
        license: "pixabay",
        licenseUrl: "https://pixabay.com/service/license-summary/",
        attribution: h.user ? `Photo by ${h.user} on Pixabay` : null,
        width: h.imageWidth ?? h.webformatWidth ?? null,
        height: h.imageHeight ?? h.webformatHeight ?? null,
        tags: (h.tags ?? "").split(",").map((t) => t.trim()).filter(Boolean).slice(0, 8),
        sourcePageUrl: h.pageURL ?? null,
      }));
  },
};
