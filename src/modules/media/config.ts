// Media module — settings access + stock provider wiring.

import { getSystemSettings } from "@/modules/ai-gateway/config";
import type { MediaSettings, StockProvider, StockSearchOptions, StockImage } from "./types";
import { openverseProvider } from "./providers/openverse";
import { pixabayProvider } from "./providers/pixabay";

/**
 * Registry — order matters: Pixabay first when configured (photo quality is
 * closest to Pexels), Openverse (keyless) always last as the guaranteed
 * baseline. Pexels joins here as soon as key issuance reopens.
 */
export const STOCK_PROVIDERS: StockProvider[] = [pixabayProvider, openverseProvider];

export function getMediaSettings(row: {
  pixabayApiKey: string | null;
  openverseClientId: string | null;
  openverseClientSecret: string | null;
} | null): MediaSettings {
  return {
    pixabayApiKey: row?.pixabayApiKey ?? null,
    openverseClientId: row?.openverseClientId ?? null,
    openverseClientSecret: row?.openverseClientSecret ?? null,
  };
}

export async function loadMediaSettings(): Promise<MediaSettings> {
  const row = await getSystemSettings();
  return getMediaSettings(row);
}

export function listAvailableProviders(settings: MediaSettings): StockProvider[] {
  return STOCK_PROVIDERS.filter((p) => p.available(settings));
}

export type StockSearchResult = {
  images: StockImage[];
  /** Per-provider status for UI transparency (like the AI status badge). */
  providers: { id: string; label: string; used: boolean; error: string | null }[];
};

/**
 * Query every available stock provider. One provider failing (rate limit,
 * network…) never breaks the whole search — its error is reported instead.
 */
export async function searchStock(options: StockSearchOptions): Promise<StockSearchResult> {
  const settings = await loadMediaSettings();
  const providers = listAvailableProviders(settings);
  const count = Math.min(Math.max(options.count ?? 8, 1), 20);

  const settled = await Promise.all(
    providers.map(async (p) => {
      try {
        const images = await p.search({ ...options, count }, settings);
        return { provider: p, images, error: null as string | null };
      } catch (e) {
        return { provider: p, images: [] as StockImage[], error: e instanceof Error ? e.message : String(e) };
      }
    })
  );

  const images: StockImage[] = [];
  const seen = new Set<string>();
  for (const { provider, images: found } of settled) {
    for (const img of found) {
      const key = `${img.provider}:${img.remoteId}`;
      if (seen.has(key)) continue;
      seen.add(key);
      images.push(img);
      if (images.length >= count * providers.length) break;
    }
  }

  return {
    images,
    providers: settled.map(({ provider, images: found, error }) => ({
      id: provider.id,
      label: provider.label,
      used: found.length > 0,
      error,
    })),
  };
}
