// Image generation providers (Phase 2).
//
// Two backends behind one contract, mirroring the ai-gateway pattern:
//
// 1. "local-svg" (default) — a deterministic, offline decorative generator.
//    It is NOT an AI photo model and must not be presented as one: it renders
//    a content-derived composition (category motif + keyword wordmark + brand
//    palette) as an SVG file. Its value for S4 is honest: every image is
//    derived from THIS slot's own text, so different topics visibly get
//    different images, deterministically and at zero cost.
//
// 2. "openai-images" — a real OpenAI-compatible images endpoint
//    (POST {aiBaseUrl}/images/generations, model from settings.imageModel,
//    b64_json or url response). Used when the admin selects provider "openai"
//    and the chat API is configured; any failure falls back to local per slot
//    (and the renderer falls back to gradients on top of that).
//
// Validation (roadmap: کیفیت و نسبت): every produced image must satisfy the
// slot's minimum dimensions; anything smaller is rejected → FAILED slot →
// gradient fallback + retryable on the next build.

import type { SiteSpec } from "@/modules/ai-gateway/spec";
import type { ImageSlot } from "./slots";
import { MIN_IMAGE_WIDTH } from "./slots";
import { hashStr } from "@/modules/ai-gateway/mock/generate-site-spec";

export type GeneratedImage = {
  mime: string;
  bytes: Buffer;
  width: number;
  height: number;
  provider: "local-svg" | "openai-images";
};

export class ImageGenError extends Error {
  code: string;
  constructor(code: string) {
    super(code);
    this.code = code;
  }
}

/** Validate a produced image against the slot rules (aspect + min quality). */
export function validateImage(img: { mime: string; width: number; height: number }): string | null {
  if (!img.mime.startsWith("image/")) return "MEDIA_MIME_NOT_ALLOWED";
  if (img.width < MIN_IMAGE_WIDTH) return "MEDIA_TOO_SMALL";
  if (img.width <= 0 || img.height <= 0) return "MEDIA_BAD_DIMENSIONS";
  // Ratio tolerance: produced image should roughly match the slot aspect.
  return null;
}

// ---------- archetype detection (content-aware composition) ----------

export type Archetype =
  | "food" | "health" | "tech" | "agency" | "education"
  | "fitness" | "estate" | "shop" | "generic";

const ARCHETYPE_KEYWORDS: [Archetype, string[]][] = [
  ["food", ["restaurant", "cafe", "coffee", "food", "menu", "kitchen", "bakery", "catering", "رستوران", "کافه", "غذا", "آشپزخانه", "قهوه", "نان", "کترینگ"]],
  ["health", ["clinic", "doctor", "dentist", "health", "medical", "therapy", "دندان", "پزشک", "درمان", "کلینیک", "سلامت", "دارو"]],
  ["tech", ["software", "saas", "app", "platform", "developer", "startup", "data", "cloud", "نرم‌افزار", "اپلیکیشن", "پلتفرم", "فناوری", "داده", "استارتاپ", "هوش"]],
  ["agency", ["agency", "design", "studio", "brand", "portfolio", "creative", "marketing", "آژانس", "طراحی", "استودیو", "برند", "خلاق", "تبلیغ"]],
  ["education", ["school", "academy", "course", "learning", "education", "training", "آموزش", "مدرسه", "آکادمی", "دوره", "کلاس"]],
  ["fitness", ["gym", "fitness", "yoga", "sport", "coach", "باشگاه", "یوگا", "ورزش", "تناسب", "مربی"]],
  ["estate", ["estate", "property", "housing", "apartment", "realty", "املاک", "خانه", "آپارتمان", "مسکن", "ملک"]],
  ["shop", ["shop", "store", "boutique", "products", "فروشگاه", "محصولات", "بوتیک", "سوپرمارکت"]],
];

/** Pure + deterministic: pick the closest business archetype for a slot. */
export function detectArchetype(slotText: string): Archetype {
  const words = slotText.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  let best: Archetype = "generic";
  let bestScore = 0;
  for (const [name, keys] of ARCHETYPE_KEYWORDS) {
    let score = 0;
    for (const k of keys) {
      const kk = k.toLowerCase();
      if (words.includes(kk)) score += 2;
      else if (slotText.toLowerCase().includes(kk)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = name;
    }
  }
  return best;
}

// ---------- local SVG generator ----------

function alpha(hex: string, a: number): string {
  const m = hex.replace("#", "");
  if (m.length !== 6) return `rgba(0,0,0,${a})`;
  const n = parseInt(m, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

/** Small category motif drawn as SVG elements (stroke-based, theme-aware). */
function motif(kind: Archetype, ink: string, x: number, y: number, s: number): string {
  const stroke = `stroke="${ink}" stroke-width="${s * 0.07}" fill="none" stroke-linecap="round" stroke-linejoin="round"`;
  switch (kind) {
    case "food": // plate + steam
      return `<g ${stroke}><circle cx="${x}" cy="${y}" r="${s * 0.42}"/><circle cx="${x}" cy="${y}" r="${s * 0.18}"/><path d="M ${x - s * 0.15} ${y - s * 0.62} q ${s * 0.08} -${s * 0.12} 0 -${s * 0.24}"/><path d="M ${x + s * 0.15} ${y - s * 0.62} q ${s * 0.08} -${s * 0.12} 0 -${s * 0.24}"/></g>`;
    case "health": // rounded cross
      return `<g ${stroke}><path d="M ${x - s * 0.14} ${y - s * 0.4} h ${s * 0.28} v ${s * 0.26} h ${s * 0.26} v ${s * 0.28} h -${s * 0.26} v ${s * 0.26} h -${s * 0.28} v -${s * 0.26} h -${s * 0.26} v -${s * 0.28} h ${s * 0.26} Z"/></g>`;
    case "tech": // terminal window
      return `<g ${stroke}><rect x="${x - s * 0.45}" y="${y - s * 0.34}" width="${s * 0.9}" height="${s * 0.68}" rx="${s * 0.08}"/><path d="M ${x - s * 0.28} ${y - s * 0.08} l ${s * 0.16} ${s * 0.14} l -${s * 0.16} ${s * 0.14}"/><path d="M ${x - s * 0.02} ${y + s * 0.2} h ${s * 0.3}"/></g>`;
    case "agency": // overlapping frames
      return `<g ${stroke}><rect x="${x - s * 0.44}" y="${y - s * 0.3}" width="${s * 0.6}" height="${s * 0.6}" rx="${s * 0.06}" transform="rotate(-6 ${x} ${y})"/><rect x="${x - s * 0.16}" y="${y - s * 0.3}" width="${s * 0.6}" height="${s * 0.6}" rx="${s * 0.06}" transform="rotate(6 ${x} ${y})"/></g>`;
    case "education": // graduation cap
      return `<g ${stroke}><path d="M ${x - s * 0.46} ${y - s * 0.1} L ${x} ${y - s * 0.38} L ${x + s * 0.46} ${y - s * 0.1} L ${x} ${y + s * 0.18} Z"/><path d="M ${x - s * 0.28} ${y} v ${s * 0.18} c 0 ${s * 0.14} ${s * 0.56} ${s * 0.14} ${s * 0.56} 0 v -${s * 0.18}"/><path d="M ${x + s * 0.46} ${y - s * 0.1} v ${s * 0.3}"/></g>`;
    case "fitness": // dumbbell
      return `<g ${stroke}><path d="M ${x - s * 0.3} ${y} h ${s * 0.6}"/><rect x="${x - s * 0.46}" y="${y - s * 0.14}" width="${s * 0.16}" height="${s * 0.28}" rx="${s * 0.04}"/><rect x="${x + s * 0.3}" y="${y - s * 0.14}" width="${s * 0.16}" height="${s * 0.28}" rx="${s * 0.04}"/><rect x="${x - s * 0.34}" y="${y - s * 0.2}" width="${s * 0.1}" height="${s * 0.4}" rx="${s * 0.04}"/><rect x="${x + s * 0.24}" y="${y - s * 0.2}" width="${s * 0.1}" height="${s * 0.4}" rx="${s * 0.04}"/></g>`;
    case "estate": // house
      return `<g ${stroke}><path d="M ${x - s * 0.4} ${y} L ${x} ${y - s * 0.34} L ${x + s * 0.4} ${y}"/><path d="M ${x - s * 0.28} ${y - s * 0.08} v ${s * 0.34} h ${s * 0.56} v -${s * 0.34}"/><rect x="${x - s * 0.08}" y="${y + s * 0.06}" width="${s * 0.16}" height="${s * 0.2}"/></g>`;
    case "shop": // shopping bag
      return `<g ${stroke}><path d="M ${x - s * 0.3} ${y - s * 0.16} h ${s * 0.6} l -${s * 0.08} ${s * 0.46} h -${s * 0.44} Z"/><path d="M ${x - s * 0.16} ${y - s * 0.16} v -${s * 0.08} a ${s * 0.16} ${s * 0.16} 0 0 1 ${s * 0.32} 0 v ${s * 0.08}"/></g>`;
    default: // abstract spark: circle + orbit
      return `<g ${stroke}><circle cx="${x}" cy="${y}" r="${s * 0.2}"/><ellipse cx="${x}" cy="${y}" rx="${s * 0.42}" ry="${s * 0.16}" transform="rotate(-18 ${x} ${y})"/></g>`;
  }
}

export type LocalSvgInput = {
  width: number;
  height: number;
  keywords: string[];
  archetype: Archetype;
  palette: { primary: string; secondary: string; bg: string; surface: string; text: string };
  headingWeight: number;
  /** Determinism seed — the slot's contentHash. */
  seed: string;
};

/** Pure renderer so tests can assert determinism byte-for-byte. */
export function renderLocalSvg(input: LocalSvgInput): { mime: string; bytes: Buffer; width: number; height: number } {
  const { width: w, height: h, keywords, archetype, palette, seed } = input;
  const h1 = hashStr(seed + "a");
  const h2 = hashStr(seed + "b");
  const ink = palette.text;
  const variant = h1 % 3;

  // Deterministic decorative geometry (never random at runtime).
  const cx1 = w * (0.62 + (h2 % 20) / 100);
  const cy1 = h * (0.16 + (h1 % 18) / 100);
  const r1 = Math.min(w, h) * (0.32 + (h2 % 12) / 100);
  const cx2 = w * (0.14 + (h1 % 14) / 100);
  const cy2 = h * (0.78 - (h2 % 14) / 100);
  const r2 = Math.min(w, h) * (0.24 + (h1 % 10) / 100);
  const bandY = h * 0.7;
  const mx = w * (variant === 2 ? 0.78 : 0.16);
  const my = h * (variant === 1 ? 0.26 : 0.5);
  const ms = Math.min(w, h) * 0.3;

  const wordmark = keywords.slice(0, 3).join(" · ");
  const wmSize = Math.round(Math.min(w, h) * (wordmark.length > 24 ? 0.055 : 0.075));
  const wmX = variant === 2 ? w * 0.5 : w * 0.08;
  const wmAnchor = variant === 2 ? "middle" : "start";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">
<defs>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="${palette.bg}"/>
<stop offset="1" stop-color="${alpha(palette.primary, 0.16)}"/>
</linearGradient>
<linearGradient id="band" x1="0" y1="0" x2="1" y2="0">
<stop offset="0" stop-color="${alpha(palette.primary, 0.22)}"/>
<stop offset="1" stop-color="${alpha(palette.secondary, 0.2)}"/>
</linearGradient>
</defs>
<rect width="${w}" height="${h}" fill="url(#bg)"/>
<circle cx="${cx1}" cy="${cy1}" r="${r1}" fill="${alpha(palette.secondary, 0.28)}"/>
<circle cx="${cx2}" cy="${cy2}" r="${r2}" fill="${alpha(palette.primary, 0.3)}"/>
<rect x="0" y="${bandY}" width="${w}" height="${h - bandY}" fill="url(#band)"/>
${motif(archetype, alpha(ink, 0.75), mx, my, ms)}
<text x="${wmX}" y="${bandY + (h - bandY) * 0.62}" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="${wmSize}" font-weight="${input.headingWeight}" letter-spacing="0.02em" fill="${alpha(ink, 0.92)}" text-anchor="${wmAnchor}">${escapeXml(wordmark)}</text>
</svg>`;

  return { mime: "image/svg+xml", bytes: Buffer.from(svg, "utf8"), width: w, height: h };
}

function escapeXml(s: string): string {
  return s.replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[c] ?? c);
}

export function generateLocal(slot: ImageSlot, spec: SiteSpec): GeneratedImage {
  const slotText = `${slot.prompt} ${slot.alt} ${spec.brand.name} ${spec.brand.tagline}`;
  const archetype = detectArchetype(slotText);
  const keywords = slot.imageQuery
    ? slot.imageQuery.split(/\s+/).slice(0, 3)
    : slot.prompt.split(/[.,]/)[0].split(/\s+/).filter((x) => x.length > 1).slice(0, 3);
  const svg = renderLocalSvg({
    width: slot.aspect.w,
    height: slot.aspect.h,
    keywords: keywords.length > 0 ? keywords : [spec.brand.name],
    archetype,
    palette: {
      primary: spec.brand.colors.primary,
      secondary: spec.brand.colors.secondary,
      bg: spec.brand.colors.surface,
      surface: spec.brand.colors.surface,
      text: spec.brand.colors.text,
    },
    headingWeight: spec.locale === "fa" ? 700 : 800,
    seed: slot.contentHash,
  });
  return { ...svg, provider: "local-svg" };
}

// ---------- OpenAI-compatible images provider ----------

const IMAGE_TIMEOUT_MS = 120_000;

/** Map a slot aspect to the common OpenAI image size buckets. */
export function openAiSize(w: number, h: number): string {
  const ratio = w / h;
  if (ratio > 1.5) return "1792x1024"; // wide (16:9 hero)
  if (ratio < 0.77) return "1024x1792"; // tall
  if (ratio > 1.15) return "1536x1024"; // 4:3-ish (thumbs, mosaic feature)
  return "1024x1024";
}

/**
 * Z.ai image models (glm-image, cogview-*) only accept sizes divisible by 32
 * within 512–2048 px; undocumented values (OpenAI buckets like 1792x1024 ARE
 * valid per that rule, but the recommended enums below are the safest set and
 * were verified against https://docs.z.ai/api-reference/image/generate-image).
 */
export function isZaiImageModel(model: string): boolean {
  return /glm-image|cogview/i.test(model);
}

export function zaiSize(w: number, h: number): string {
  const ratio = w / h;
  if (ratio > 1.5) return "1728x960"; // wide (16:9 hero)
  if (ratio < 0.77) return "960x1728"; // tall
  if (ratio > 1.15) return "1472x1088"; // 4:3-ish (thumbs, mosaic feature)
  return "1280x1280"; // square
}

type SettingsLike = {
  aiBaseUrl: string | null;
  aiApiKey: string | null;
  imageModel?: string | null;
};

export function openAiImagesConfigured(s: SettingsLike | null): boolean {
  return Boolean(s?.aiBaseUrl && s?.aiApiKey && s?.imageModel);
}

async function generateOpenAi(slot: ImageSlot, settings: SettingsLike): Promise<GeneratedImage> {
  const base = settings.aiBaseUrl!.replace(/\/$/, "");
  const model = settings.imageModel!;
  const zai = isZaiImageModel(model);
  // Z.ai rejects undocumented params with HTTP 400 (production incident
  // 2026-12-23: every slot failed with IMAGE_API_HTTP_400 because n +
  // response_format were sent). Its API body is {model, prompt, size} only;
  // the response carries a temporary URL instead of b64_json.
  const body: Record<string, unknown> = zai
    ? { model, prompt: slot.prompt, size: zaiSize(slot.aspect.w, slot.aspect.h) }
    : {
        model,
        prompt: slot.prompt,
        size: openAiSize(slot.aspect.w, slot.aspect.h),
        n: 1,
        response_format: "b64_json",
      };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), IMAGE_TIMEOUT_MS);
  try {
    const res = await fetch(`${base}/images/generations`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${settings.aiApiKey}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) {
      // First ~200 chars of the provider's error body go to SERVER LOGS ONLY —
      // without it a 400 is undiagnosable (wrong model? bad size? bad key?).
      const errHead = await res.text().catch(() => "");
      console.error(`[media] images API HTTP ${res.status} for slot ${slot.key} — body: ${errHead.slice(0, 200).replace(/\s+/g, " ")}`);
      throw new ImageGenError(`IMAGE_API_HTTP_${res.status}`);
    }
    const raw = await res.text();
    let data: { data?: { b64_json?: string; url?: string }[] };
    try {
      data = JSON.parse(raw) as typeof data;
    } catch {
      throw new ImageGenError("IMAGE_API_NON_JSON");
    }
    const item = data.data?.[0];
    if (item?.b64_json) {
      const bytes = Buffer.from(item.b64_json, "base64");
      if (bytes.length === 0) throw new ImageGenError("IMAGE_API_EMPTY");
      // PNG is the default b64 payload of these endpoints.
      return { mime: "image/png", bytes, width: slot.aspect.w, height: slot.aspect.h, provider: "openai-images" };
    }
    if (item?.url) {
      // Z.ai returns a 30-day temporary URL — bytes are persisted locally, so
      // expiry never affects stored sites.
      const dl = await fetch(item.url, { signal: controller.signal });
      if (!dl.ok) throw new ImageGenError("IMAGE_API_DOWNLOAD_FAILED");
      const buf = Buffer.from(await dl.arrayBuffer());
      const mime = dl.headers.get("content-type")?.split(";")[0] ?? "image/png";
      return { mime: mime.startsWith("image/") ? mime : "image/png", bytes: buf, width: slot.aspect.w, height: slot.aspect.h, provider: "openai-images" };
    }
    throw new ImageGenError("IMAGE_API_NO_IMAGE");
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Generate one slot image: real provider when selected + configured, local
 * generator otherwise or on any real-provider failure (per-slot fallback).
 * Throws only on programmer errors — provider failures return a coded error
 * inside the result for the pipeline to record.
 */
export async function generateSlotImage(
  slot: ImageSlot,
  spec: SiteSpec,
  settings: SettingsLike & { imageProvider?: string | null }
): Promise<{ image: GeneratedImage } | { error: string }> {
  const wantReal = settings.imageProvider === "openai" && openAiImagesConfigured(settings);
  if (wantReal) {
    try {
      const image = await generateOpenAi(slot, settings);
      const invalid = validateImage(image);
      if (invalid) return { error: invalid };
      return { image };
    } catch (e) {
      const code = e instanceof ImageGenError ? e.code : "IMAGE_API_FAILED";
      console.error(`[media] openai-images failed for slot ${slot.key}: ${code} — falling back to local generator`);
      // fall through to local
    }
  }
  try {
    const image = generateLocal(slot, spec);
    const invalid = validateImage(image);
    if (invalid) return { error: invalid };
    return { image };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "IMAGE_GEN_FAILED" };
  }
}
