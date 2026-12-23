// AI image generation — text-to-image through an OpenAI-style
// POST /images/generations endpoint (Z.ai GLM-Image, OpenAI, and any
// compatible gateway). Generated files are saved into the same Asset
// library (with prompt + model metadata) because provider links expire
// (Z.ai URLs die after ~30 days) and must never be hot-linked on sites.

import { getSystemSettings } from "@/modules/ai-gateway/config";
import { downloadImage, saveAiAsset } from "./store";
import type { Asset } from "@prisma/client";

export type AiImageSettings = {
  aiBaseUrl: string | null;
  aiApiKey: string | null;
  aiImageUrl: string | null;
  aiImageModel: string | null;
};

export const DEFAULT_AI_IMAGE_MODEL = "glm-image";
export const DEFAULT_AI_IMAGE_SIZE = "1344x768"; // landscape hero-friendly

function joinUrl(base: string, suffix: string): string {
  return `${base.replace(/\/+$/, "")}${suffix}`;
}

/** True when an image generation call can actually be made. */
export function isAiImageConfigured(
  s: Pick<AiImageSettings, "aiBaseUrl" | "aiApiKey" | "aiImageUrl"> | null
): boolean {
  return Boolean(s && s.aiApiKey && (s.aiImageUrl || s.aiBaseUrl));
}

/** Explicit aiImageUrl wins; otherwise derive from the chat base URL. */
export function resolveImageEndpoint(
  s: Pick<AiImageSettings, "aiBaseUrl" | "aiImageUrl">
): string | null {
  if (s.aiImageUrl) return s.aiImageUrl;
  if (s.aiBaseUrl) return joinUrl(s.aiBaseUrl, "/images/generations");
  return null;
}

type ImagesApiResponse = {
  data?: { url?: string | null; b64_json?: string | null }[];
};

export class AiImageError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "AiImageError";
    this.status = status;
  }
}

/**
 * Generate an image from a prompt and persist it into the Asset library.
 * Returns the stored Asset (served afterwards via /api/media/<id>).
 */
export async function generateAiAsset(args: {
  prompt: string;
  size?: string;
  quality?: "standard" | "hd";
}): Promise<Asset> {
  const settings = await getSystemSettings();
  if (!settings) throw new AiImageError("Settings row is missing.");

  const endpoint = resolveImageEndpoint(settings);
  if (!endpoint || !settings.aiApiKey) {
    throw new AiImageError(
      "AI image generation is not configured — set an API key (and optionally the images endpoint) in admin settings."
    );
  }

  const model = settings.aiImageModel || DEFAULT_AI_IMAGE_MODEL;
  const body: Record<string, unknown> = {
    model,
    prompt: args.prompt,
    size: args.size ?? DEFAULT_AI_IMAGE_SIZE,
  };
  if (args.quality) body.quality = args.quality;

  let res: Response;
  try {
    res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${settings.aiApiKey}`,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(120_000), // image models are slow (5–30 s+)
      cache: "no-store",
    });
  } catch (e) {
    throw new AiImageError(`image API request failed: ${String(e)}`);
  }
  if (!res.ok) {
    const text = (await res.text().catch(() => "")).slice(0, 300);
    throw new AiImageError(`image API returned HTTP ${res.status}${text ? `: ${text}` : ""}`, res.status);
  }

  const data = (await res.json().catch(() => null)) as ImagesApiResponse | null;
  const item = data?.data?.[0];
  if (!item) throw new AiImageError("image API response has no data[] entry");

  // Two response flavors: direct URL (Z.ai) or base64 (OpenAI-style).
  if (item.url) {
    const { buffer, mime } = await downloadImage(item.url);
    return saveAiAsset({ buffer, mime, originUrl: item.url, prompt: args.prompt, model });
  }
  if (item.b64_json) {
    const buffer = Buffer.from(item.b64_json, "base64");
    const mime = sniffPngOrJpeg(buffer);
    return saveAiAsset({ buffer, mime, prompt: args.prompt, model });
  }
  throw new AiImageError("image API response has neither url nor b64_json");
}

/** Minimal magic-byte sniffing for base64 responses without a mime header. */
function sniffPngOrJpeg(buffer: Buffer): string {
  if (buffer.length > 8 && buffer[0] === 0x89 && buffer[1] === 0x50) return "image/png";
  if (buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8) return "image/jpeg";
  return "image/jpeg"; // safest default for generated bitmaps
}
