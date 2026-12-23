// Media module — shared types for the image pipeline.
// Three sources feed one Asset library: STOCK (Openverse / Pixabay / later
// Pexels), UPLOAD (site owner) and AI (text-to-image via the AI gateway).

export type StockProviderId = "openverse" | "pixabay" | "pexels";

/** Normalized stock search result — provider-agnostic. */
export type StockImage = {
  provider: StockProviderId;
  remoteId: string;
  /** Full-size image URL (we download and cache this file). */
  originUrl: string;
  /** Small preview for grids/UI — never downloaded, hot-linked read-only. */
  thumbUrl: string;
  title: string | null;
  altText: string | null;
  photographer: string | null;
  /** Short license code, e.g. "cc0", "by", "pixabay". */
  license: string | null;
  licenseUrl: string | null;
  /** Ready-made credit line. */
  attribution: string | null;
  width: number | null;
  height: number | null;
  tags: string[];
  /** Provider page for the image (details / higher-res / license text). */
  sourcePageUrl: string | null;
};

export type StockSearchOptions = {
  query: string;
  /** Max results per provider (default 8). */
  count?: number;
  /** Safe-search filter (default true). */
  safe?: boolean;
};

export type MediaSettings = {
  pixabayApiKey: string | null;
  openverseClientId: string | null;
  openverseClientSecret: string | null;
};

export type StockProvider = {
  id: StockProviderId;
  label: string;
  /** Whether this provider can run with the current settings. */
  available(settings: MediaSettings): boolean;
  /** Search; throws MediaProviderError on transport/API failure. */
  search(options: StockSearchOptions, settings: MediaSettings): Promise<StockImage[]>;
};

export class MediaProviderError extends Error {
  provider: string;
  status?: number;
  constructor(provider: string, message: string, status?: number) {
    super(`[${provider}] ${message}`);
    this.name = "MediaProviderError";
    this.provider = provider;
    this.status = status;
  }
}

/** Asset row shape returned to the UI (never leaks file paths). */
export type AssetView = {
  id: string;
  source: string;
  provider: string | null;
  url: string; // /api/media/<id>
  thumbUrl: string; // remote thumb for stock, url for the rest
  title: string | null;
  altText: string | null;
  photographer: string | null;
  license: string | null;
  licenseUrl: string | null;
  attribution: string | null;
  width: number | null;
  height: number | null;
  tags: string[];
  prompt: string | null;
  size: number;
  createdAt: string;
};
