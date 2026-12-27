// Media ref contract — the shared, CLIENT-SAFE half of the media module.
//
// `sf-media:<id>` is the only image reference shape the renderer accepts.
// This file must stay free of node:* imports: it is imported by the client
// island `runtime-engine/media.tsx`. (Server-only helpers live in slots.ts,
// which re-exports these for API/module callers.)

/** True for a well-formed opaque media reference: "sf-media:<id>". */
export function isMediaRef(v: unknown): v is string {
  return typeof v === "string" && /^sf-media:[A-Za-z0-9]{10,64}$/.test(v);
}

/** Extract a media ref from an unknown prop value; anything else → null. */
export function mediaRefOf(v: unknown): string | null {
  return isMediaRef(v) ? v : null;
}

/** URL for serving a ref (used by renderer and by the picker preview). */
export function mediaUrl(ref: string): string {
  return `/api/media/${ref.slice("sf-media:".length)}`;
}
