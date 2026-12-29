"use client";

// SessionGuard — stale-tab account-switch detection.
//
// The bug: tab 1 shows pages rendered for user A (already in browser memory).
// In tab 2 the user logs out and logs in as user B. Tab 1 STILL shows A's
// content — every web app behaves this way, because a rendered page lives in
// the browser tab and no server request fires until the next navigation. All
// server interactions correctly fail (ownership checks are per-request), but
// the stale DOM still discloses whatever was rendered for A.
//
// Fix: the tab continuously revalidates WHO it is showing. On focus /
// visibility change / a slow poll, it calls /api/auth/me and compares the
// session user against the user the page was rendered for. Mismatch → hard
// navigation that wipes the stale DOM:
//   - session gone (logged out)          → /login?stale=1 (friendly notice)
//   - different user signed in           → /dashboard (fresh page for the
//     new account — never a trace of A)
// A BroadcastChannel additionally broadcasts explicit sign-outs so sibling
// tabs react instantly instead of waiting for focus.

import { useEffect } from "react";

const CHANNEL = "sf-session";
const POLL_MS = 45_000;

export function SessionGuard({ userId }: { userId: string }) {
  useEffect(() => {
    let alive = true;
    let last = 0;

    async function revalidate(reason: string) {
      if (!alive) return;
      // Pace identical triggers: a focus burst should not fan out into many
      // parallel /api/auth/me calls.
      const now = Date.now();
      if (now - last < 1500) return;
      last = now;
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (!alive) return;
        if (!res.ok) return; // transient server error — keep the tab as-is
        const data = (await res.json()) as { user: { id: string } | null };
        if (!alive) return;
        if (!data.user) {
          // Logged out (in this or another tab) — no fresh render is possible.
          window.location.replace("/login?stale=1");
          return;
        }
        if (data.user.id !== userId) {
          // Another account signed in. Hard-navigate: the new user's own
          // dashboard renders for their session; the old DOM is destroyed.
          window.location.replace("/dashboard");
        }
      } catch {
        // Offline / dev-server restart — never punish the user for this.
      }
    }

    function visible() {
      return typeof document === "undefined" || document.visibilityState === "visible";
    }

    const onFocus = () => {
      if (visible()) revalidate("focus");
    };
    const onVisibility = () => {
      if (visible()) revalidate("visibility");
    };
    const interval = setInterval(() => {
      if (visible()) revalidate("poll");
    }, POLL_MS);
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);

    // Cross-tab sign-out: the SignOutButton broadcasts before navigating.
    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel(CHANNEL);
      channel.onmessage = (ev: MessageEvent) => {
        if (ev.data?.type === "logout") {
          // Another tab signed out — this tab's session cookie is gone.
          window.location.replace("/login?stale=1");
        }
      };
    } catch {
      // No BroadcastChannel (very old browser) — polling still covers it.
    }

    return () => {
      alive = false;
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
      channel?.close();
    };
  }, [userId]);

  return null;
}
