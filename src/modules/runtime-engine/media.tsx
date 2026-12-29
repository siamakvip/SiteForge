"use client";

// SfImage — the single image renderer for generated site pages (Phase 2, S4).
//
// Design (acceptance criteria 2/3 + RTL/theme rule):
// - The wrapper ALWAYS paints the brand gradient — if the asset is missing,
//   failed, or the request errors, the slot degrades invisibly (the img is
//   hidden; the gradient stays). Rendering can never break.
// - Only well-formed "sf-media:<id>" refs render an <img>; anything else
//   (raw URLs from prompt injection, legacy labels) is ignored → gradient.
// - lazy loading by default; the hero LCP image opts out via `eager`.
// - object-cover + explicit aspect-ratio keep the slot's ratio stable in
//   both themes and both RTL/LTR directions.

import { useState } from "react";
import { mediaRefOf, mediaUrl } from "@/modules/media/refs";

export type SfImageProps = {
  refValue: unknown;
  alt: string;
  /** Gradient seed used while no ref / on failure. */
  seed: string;
  seedIndex?: number;
  /** CSS aspect-ratio, e.g. "16 / 9" or "1 / 1". */
  aspect: string;
  className?: string;
  style?: React.CSSProperties;
  /** Hero LCP images load eagerly with high priority. */
  eager?: boolean;
  /** Gradient painter (from helpers) injected to avoid a client-side import cycle. */
  gradient: string;
  /** Overlay badges rendered above the image (positioned absolutely). */
  children?: React.ReactNode;
};

export function SfImage({
  refValue,
  alt,
  seed,
  seedIndex = 0,
  aspect,
  className = "",
  style,
  eager = false,
  gradient,
  children,
}: SfImageProps) {
  const ref = mediaRefOf(refValue);
  const [broken, setBroken] = useState(false);
  const showImg = ref !== null && !broken;

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{ background: gradient, aspectRatio: aspect, ...style }}
      aria-hidden="true"
    >
      {showImg ? (
        // eslint-disable-next-line @next/next/no-img-element
        // Runtime sites are served by our own media route with cache headers;
        // next/image adds no value for arbitrary user/generated bitmaps.
        <img
          src={mediaUrl(ref)}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          fetchPriority={eager ? "high" : undefined}
          onError={() => setBroken(true)}
          className="absolute inset-0 h-full w-full object-cover"
          data-sf-media={ref}
        />
      ) : (
        <span className="absolute inset-0" data-sf-slot-seed={seed} data-sf-slot-index={seedIndex} />
      )}
      {children}
    </div>
  );
}
