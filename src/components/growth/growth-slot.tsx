"use client";

// GrowthSlot — the single customer-facing offer renderer (spec §1/§6: no page
// implements its own offer logic). It fetches from the central placement API,
// reports REAL impressions (visibility + dwell), clicks and dismissals, and
// renders NOTHING when the engine returns no eligible offers — an empty
// placement must never draw attention to itself.

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { makeT, type TranslationKey } from "@/i18n/client";
import {
  Bell, CreditCard, Gift, Globe, Package, Rocket, Shield,
  Sparkles, TrendingUp, X, Zap, type LucideIcon,
} from "lucide-react";

export type GrowthOfferDTO = {
  eventId: string;
  id: string;
  slug: string;
  type: string;
  title: string;
  description: string | null;
  icon: string | null;
  cta: { label: string; href: string } | null;
  essential: boolean;
};

const ICON_MAP: Record<string, LucideIcon> = {
  sparkles: Sparkles,
  globe: Globe,
  zap: Zap,
  "credit-card": CreditCard,
  gift: Gift,
  rocket: Rocket,
  shield: Shield,
  trending: TrendingUp,
  package: Package,
  bell: Bell,
};

const IMPRESSION_DWELL_MS = 800;

export function GrowthSlot({
  placement,
  locale,
  limit,
  variant = "card",
  domainId,
  showHeading = false,
  className = "",
}: {
  placement: string;
  locale: string;
  limit?: number;
  variant?: "card" | "banner" | "compact";
  domainId?: string;
  showHeading?: boolean;
  className?: string;
}) {
  const t = makeT(locale);
  const [offers, setOffers] = useState<GrowthOfferDTO[] | null>(null);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const impressed = useRef<Set<string>>(new Set());
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const observer = useRef<IntersectionObserver | null>(null);

  const postEvent = useCallback(
    (eventId: string, type: "impression" | "click" | "dismiss") => {
      try {
        void fetch("/api/growth/events", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ eventId, type }),
          keepalive: true,
        });
      } catch {
        /* beacons are best-effort */
      }
    },
    []
  );

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({ placement });
    if (limit) params.set("limit", String(limit));
    if (domainId) params.set("domainId", domainId);
    fetch(`/api/growth/offers?${params.toString()}`, { headers: { Accept: "application/json" } })
      .then((res) => (res.ok ? res.json() : { offers: [] }))
      .then((data: { offers?: GrowthOfferDTO[] }) => {
        if (!cancelled) setOffers(Array.isArray(data.offers) ? data.offers : []);
      })
      .catch(() => {
        if (!cancelled) setOffers([]);
      });
    return () => {
      cancelled = true;
      for (const timer of timers.current.values()) clearTimeout(timer);
      timers.current.clear();
      observer.current?.disconnect();
    };
  }, [placement, limit, domainId]);

  const trackImpression = useCallback(
    (node: Element | null, eventId: string) => {
      if (!node) return;
      observer.current ??= new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const id = (entry.target as HTMLElement).dataset.eventId;
            if (!id) continue;
            if (entry.isIntersecting && !impressed.current.has(id)) {
              const existing = timers.current.get(id);
              if (existing) clearTimeout(existing);
              timers.current.set(
                id,
                setTimeout(() => {
                  impressed.current.add(id);
                  postEvent(id, "impression");
                  timers.current.delete(id);
                }, IMPRESSION_DWELL_MS)
              );
            } else if (!entry.isIntersecting) {
              const existing = timers.current.get(id);
              if (existing) {
                clearTimeout(existing);
                timers.current.delete(id);
              }
            }
          }
        },
        { threshold: 0.5 }
      );
      observer.current.observe(node);
    },
    [postEvent]
  );

  const dismiss = (eventId: string) => {
    postEvent(eventId, "dismiss");
    setHidden((prev) => new Set(prev).add(eventId));
  };

  if (offers === null) return null;
  const visible = offers.filter((o) => !hidden.has(o.eventId));
  if (visible.length === 0) return null;

  const heading = showHeading ? (
    <div className="mb-3">
      <h2 className="text-sm font-semibold text-white">{t("growth.recommendedTitle")}</h2>
      <p className="mt-0.5 text-xs text-slate-500">{t("growth.recommendedSub")}</p>
    </div>
  ) : null;

  if (variant === "banner") {
    const offer = visible[0];
    const Icon = offer.icon ? ICON_MAP[offer.icon] ?? Sparkles : Sparkles;
    return (
      // Impression anchors on the BANNER ITSELF (audit §3): an impression means
      // "the customer saw the offer card", not "the customer saw the CTA
      // button". CTA-less banners still register impressions this way.
      <div
        ref={(node) => trackImpression(node, offer.eventId)}
        data-event-id={offer.eventId}
        className={`noise relative overflow-hidden rounded-2xl border border-line bg-surface/60 p-4 ${className}`}
      >
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/[0.06]">
            <Icon className="h-4 w-4 text-indigo-300" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{offer.title}</p>
            {offer.description ? <p className="mt-0.5 line-clamp-2 text-xs text-slate-400">{offer.description}</p> : null}
          </div>
          {offer.cta ? (
            <Link
              href={offer.cta.href}
              onClick={() => postEvent(offer.eventId, "click")}
              className="btn-grad inline-flex h-9 shrink-0 items-center rounded-xl px-4 text-xs font-semibold text-white"
            >
              {offer.cta.label || t("growth.ctaDefault")}
            </Link>
          ) : null}
          <button
            type="button"
            aria-label={t("growth.dismiss")}
            onClick={() => dismiss(offer.eventId)}
            className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-slate-500 transition-colors hover:bg-white/[0.06] hover:text-slate-300"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  }

  if (variant === "compact") {
    return (
      <div className={`rounded-2xl border border-line bg-surface/60 p-4 ${className}`}>
        {heading}
        <ul className="space-y-2">
          {visible.map((offer) => {
            const Icon = offer.icon ? ICON_MAP[offer.icon] ?? Sparkles : Sparkles;
            return (
              <li
                key={offer.eventId}
                data-event-id={offer.eventId}
                ref={(node) => trackImpression(node, offer.eventId)}
                className="flex items-center gap-3 rounded-xl border border-line/60 bg-white/[0.02] px-3 py-2.5"
              >
                <Icon className="h-4 w-4 shrink-0 text-indigo-300" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-white">{offer.title}</p>
                  {offer.description ? <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">{offer.description}</p> : null}
                </div>
                {offer.cta ? (
                  <Link
                    href={offer.cta.href}
                    onClick={() => postEvent(offer.eventId, "click")}
                    className="shrink-0 text-[11px] font-semibold text-indigo-300 hover:text-indigo-200"
                  >
                    {offer.cta.label || t("growth.ctaDefault")} →
                  </Link>
                ) : null}
                <button
                  type="button"
                  aria-label={t("growth.dismiss")}
                  onClick={() => dismiss(offer.eventId)}
                  className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-slate-600 hover:text-slate-400"
                >
                  <X className="h-3 w-3" />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  // variant = "card"
  return (
    <div className={className}>
      {heading}
      <div className="grid gap-4 sm:grid-cols-2">
        {visible.map((offer) => {
          const Icon = offer.icon ? ICON_MAP[offer.icon] ?? Sparkles : Sparkles;
          return (
            <div
              key={offer.eventId}
              data-event-id={offer.eventId}
              ref={(node) => trackImpression(node, offer.eventId)}
              className="noise relative flex flex-col overflow-hidden rounded-2xl border border-line bg-surface/60 p-5"
            >
              <button
                type="button"
                aria-label={t("growth.dismiss")}
                onClick={() => dismiss(offer.eventId)}
                className="absolute end-3 top-3 grid h-7 w-7 place-items-center rounded-lg text-slate-500 transition-colors hover:bg-white/[0.06] hover:text-slate-300"
              >
                <X className="h-3.5 w-3.5" />
              </button>
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/[0.06]">
                <Icon className="h-5 w-5 text-indigo-300" />
              </span>
              <h3 className="mt-3 text-sm font-bold text-white">{offer.title}</h3>
              {offer.description ? (
                <p className="mt-1.5 flex-1 text-xs leading-relaxed text-slate-400">{offer.description}</p>
              ) : (
                <div className="flex-1" />
              )}
              {offer.cta ? (
                <Link
                  href={offer.cta.href}
                  onClick={() => postEvent(offer.eventId, "click")}
                  className="btn-grad mt-4 inline-flex h-9 w-fit items-center rounded-xl px-4 text-xs font-semibold text-white"
                >
                  {offer.cta.label || t("growth.ctaDefault")}
                </Link>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
