"use client";

// First-party analytics beacon for PUBLIC site views only (Phase 4).
// Fired once per mount; never blocks rendering and never sends identifiers —
// the referrer is reduced to its host server-side.

import { useEffect } from "react";

export function TrackView({ publicSlug, trackPath }: { publicSlug: string; trackPath: string }) {
  useEffect(() => {
    const ref = document.referrer || undefined;
    fetch("/api/public/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ publicSlug, path: trackPath, referrer: ref }),
      keepalive: true,
    }).catch(() => {
      // Analytics must never break the visitor's page.
    });
  }, [publicSlug, trackPath]);
  return null;
}
