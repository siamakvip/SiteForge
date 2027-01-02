"use client";

// Product film player — ported from the approved étude (01-landing-final
// parity): charcoal frame, sky play button, native controls appear on play,
// back to the veil when the film ends.

import { useId, useRef } from "react";
import { makeT, type TranslationKey } from "@/i18n/client";

export function FilmPlayer({ locale }: { locale: string }) {
  const t = makeT(locale);
  const id = useId();
  const videoRef = useRef<HTMLVideoElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  function play() {
    const v = videoRef.current;
    const wrap = wrapRef.current;
    if (!v || !wrap) return;
    wrap.classList.add("playing");
    v.controls = true;
    v.play();
  }

  function onEnded() {
    const v = videoRef.current;
    const wrap = wrapRef.current;
    if (!v || !wrap) return;
    wrap.classList.remove("playing");
    v.controls = false;
    v.currentTime = 0;
  }

  const tt = (k: string) => t(k as TranslationKey);

  // Per-locale intro film (v3): the fa film demos Cafe Oura in Persian,
  // the en film demos Maple & Bean in English. The old bilingual v3b film
  // is fully replaced by these two.
  const filmSrc =
    locale === "fa" ? "/film/siteforge-film-fa-v3.mp4" : "/film/siteforge-film-en-v3.mp4";

  return (
    <div className="player" id={id} ref={wrapRef}>
      <div className="player-frame">
        <video ref={videoRef} src={filmSrc} preload="metadata" playsInline onEnded={onEnded} />
        <div className="player-veil">
          <button className="play-btn" aria-label={tt("film.play")} onClick={play} type="button">
            <svg width="30" height="34" viewBox="0 0 30 34" aria-hidden="true">
              <path
                d="M2 3.2C2 1.6 3.7.6 5.1 1.4l24 14.3c1.4.8 1.4 2.8 0 3.6l-24 14.3C3.7 34.4 2 33.4 2 31.8V3.2Z"
                fill="#202124"
              />
            </svg>
          </button>
        </div>
        <span className="player-hint">
          <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path d="M1.5 5v4h2.8L8 12.2V1.8L4.3 5H1.5Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
            <path d="M10.5 4.5a3.5 3.5 0 010 5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          </svg>
          <span>{tt("film.hint")}</span>
        </span>
        <span className="player-chip">
          <svg width="10" height="12" viewBox="0 0 10 12" aria-hidden="true">
            <path
              d="M1 1.5C1 .8 1.8.4 2.4.8l7 4.4c.6.4.6 1.3 0 1.7l-7 4.4c-.6.4-1.4 0-1.4-.7V1.5Z"
              fill="currentColor"
            />
          </svg>
          <span>{tt("film.chip")}</span>
        </span>
      </div>
    </div>
  );
}
