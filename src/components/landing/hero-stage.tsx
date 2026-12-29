"use client";

// Approved landing hero — a single stage with two sequential panes:
//   slide 1  hero text + isometric build scene (draws itself piece by piece)
//   slide 2  "watch your site take shape" + the app window (builds step by
//            step: window chrome → menus/panels → page content → edit tools)
// The 18s loop and per-element keyframes are ported 1:1 from the approved
// étude (01-landing-v7.html): hidden base state in CSS, bespoke @keyframes
// injected on mount (no animation-delay) so every loop restarts from zero.

import { useEffect } from "react";
import { makeT, type TranslationKey } from "@/i18n/client";
import { SceneSvg } from "@/components/landing/scene-svg";

const EASE = "cubic-bezier(.22,1,.36,1)";
const CYCLE = 18; // seconds — keep in sync with globals.css

export function HeroStage({ locale, ctaHref }: { locale: string; ctaHref: string }) {
  const t = makeT(locale);

  useEffect(() => {
    try {
      if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const d = document;
      const pct = (s: number) => `${((s / CYCLE) * 100).toFixed(3)}%`;
      const out: string[] = [];
      function put(el: Element, name: string, body: string, tf?: string) {
        out.push(`@keyframes ${name}{${body}}`);
        (el as HTMLElement).style.animation = `${name} ${CYCLE}s ${tf ?? "linear"} 0s infinite both`;
      }
      // 1) hero text column — lines appear one by one
      d.querySelectorAll(".pane-hero .tIn").forEach((el, i) => {
        const s0 = 0.25 + i * 0.38;
        put(
          el,
          `sfT${i}`,
          `0%,${pct(s0)}{opacity:0; transform:translateY(16px); animation-timing-function:${EASE}} ` +
            `${pct(s0 + 0.7)},100%{opacity:1; transform:none}`
        );
      });
      // 2) isometric scene — lines draw, pieces fade in
      const svg = d.querySelector(".pane-hero .scene > svg");
      if (svg) {
        let j = 0;
        svg.querySelectorAll("line").forEach((el) => {
          if (el.getAttribute("stroke-dasharray")) {
            const s0 = 1.05 + j * 0.06;
            put(
              el,
              `sfK${j}`,
              `0%,${pct(s0)}{opacity:0; animation-timing-function:${EASE}} ${pct(s0 + 0.5)},100%{opacity:1}`
            );
          } else {
            el.setAttribute("pathLength", "1");
            const s0 = 0.9 + j * 0.075;
            put(
              el,
              `sfL${j}`,
              `0%,${pct(s0)}{stroke-dashoffset:1} ${pct(s0 + 0.8)},100%{stroke-dashoffset:0}`
            );
          }
          j++;
        });
        svg.querySelectorAll("polygon").forEach((el, i) => {
          const s0 = 1.15 + i * 0.045;
          put(
            el,
            `sfP${i}`,
            `0%,${pct(s0)}{opacity:0; animation-timing-function:${EASE}} ${pct(s0 + 0.55)},100%{opacity:1}`
          );
        });
        svg.querySelectorAll("circle").forEach((el, i) => {
          const s0 = 2.5 + i * 0.07;
          put(
            el,
            `sfC${i}`,
            `0%,${pct(s0)}{opacity:0; animation-timing-function:${EASE}} ${pct(s0 + 0.6)},100%{opacity:1}`
          );
        });
      }
      // 3) floating panels — the scene completes with them
      d.querySelectorAll(".pane-hero .scene .fp").forEach((el, i) => {
        const s0 = 2.3 + i * 0.4;
        put(
          el,
          `sfF${i}`,
          `0%,${pct(s0)}{opacity:0; transform:translateY(12px); animation-timing-function:${EASE}} ` +
            `${pct(s0 + 0.5)},100%{opacity:1; transform:none}`
        );
      });
      // ── slide 2: the app window builds step by step ──
      function rise(el: Element, name: string, s0: number, dur: number, dy = 10) {
        put(
          el,
          name,
          `0%,${pct(s0)}{opacity:0; transform:translateY(${dy}px); animation-timing-function:${EASE}} ` +
            `${pct(s0 + dur)},100%{opacity:1; transform:none}`
        );
      }
      // 1) window chrome — title bar
      d.querySelectorAll(".pane-app .app-title > *").forEach((el, i) => {
        rise(el, `sfA0_${i}`, 7.6 + i * 0.15, 0.5, -8);
      });
      // 2) menus, item by item
      d.querySelectorAll(".pane-app .app-side > *").forEach((el, i) => {
        rise(el, `sfA1_${i}`, 8.3 + i * 0.08, 0.45, 8);
      });
      // inspector panel appears — its content lands in step 4
      const insp = d.querySelector(".pane-app .app-insp");
      if (insp) rise(insp, "sfA2", 8.5, 0.55, 14);
      // 3) page content: nav → hero → cards
      d.querySelectorAll(".pane-app .app-canvas .mini-site > *").forEach((el, i) => {
        rise(el, `sfA3_${i}`, 9.2 + i * 0.4, 0.55, 12);
      });
      d.querySelectorAll(".pane-app .mini-cards .c").forEach((el, i) => {
        rise(el, `sfA4_${i}`, 10.1 + i * 0.15, 0.45, 10);
      });
      // 4) editing tools: fields, agent button, note
      d.querySelectorAll(".pane-app .app-insp > *").forEach((el, i) => {
        rise(el, `sfA5_${i}`, 10.5 + i * 0.15, 0.45, 10);
      });
      d.querySelectorAll(".s2-text > *").forEach((el, i) => {
        rise(el, `sfS${i}`, 7.4 + i * 0.3, 0.6, 16);
      });
      const st = d.createElement("style");
      st.id = "sf-tl";
      st.textContent = out.join("\n");
      d.head.appendChild(st);
      return () => {
        st.remove();
      };
    } catch {
      /* animation is decorative — never break the page */
    }
  });

  const tt = (k: string) => t(k as TranslationKey);

  return (
    <>
      {/* ── slide 1 ── */}
      <div className="hero-grid pane pane-hero">
        <div>
          <span className="eyebrow tIn">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path d="M7 0L14 7L7 14L0 7Z" fill="#83C5F2" />
            </svg>
            <span>{tt("hero.eyebrow")}</span>
          </span>
          <h1 className="tIn">
            <span>{tt("hero.h1a")}</span> <span>{tt("hero.h1b")}</span>
            <br />
            <span className="sky">{tt("hero.h1c")}</span>
          </h1>
          <p className="sub tIn">{tt("hero.sub")}</p>
          <div className="cta-row tIn">
            <a className="btn btn-cta" href={ctaHref}>
              {tt("hero.cta")}
            </a>
            <span className="cta-note">{tt("hero.note")}</span>
          </div>
        </div>

        <div className="scene" aria-hidden="true">
          <SceneSvg />
          <div className="fp fp-plan">
            <div className="t">
              <span className="live"></span>
              <span>{tt("fp.plan")}</span>
            </div>
            <ol>
              <li className="done">
                <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
                  <circle cx="7.5" cy="7.5" r="7" fill="rgba(131,197,242,.18)" />
                  <path d="M4.4 7.8L6.5 9.8L10.7 5.4" stroke="#83C5F2" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>{tt("fp.plan1")}</span>
              </li>
              <li className="done">
                <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
                  <circle cx="7.5" cy="7.5" r="7" fill="rgba(131,197,242,.18)" />
                  <path d="M4.4 7.8L6.5 9.8L10.7 5.4" stroke="#83C5F2" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>{tt("fp.plan2")}</span>
              </li>
              <li className="run">
                <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
                  <circle cx="7.5" cy="7.5" r="7" stroke="#83C5F2" strokeWidth="1.6" strokeDasharray="22 10" strokeLinecap="round" />
                </svg>
                <span>{tt("fp.plan3")}</span>
              </li>
            </ol>
          </div>
          <div className="fp fp-tpl">
            <div className="t">
              <span>{tt("fp.tpl")}</span> <span>{tt("fp.tplN")}</span>
            </div>
            <div className="grid">
              <div className="th sel" style={{ background: "#F7EEE5" }}>
                <i style={{ insetInline: "16%", top: "20%", height: "16%", background: "#2B2B31" }}></i>
                <i style={{ insetInlineStart: "16%", top: "48%", width: "34%", height: "14%", background: "#83C5F2" }}></i>
                <i style={{ insetInlineEnd: "16%", bottom: "14%", width: "30%", height: "26%", background: "#EBC9B1" }}></i>
              </div>
              <div className="th" style={{ background: "#FFFFFF" }}>
                <i style={{ insetInline: "16%", top: "22%", height: "14%", background: "#202124" }}></i>
                <i style={{ insetInline: "16%", top: "48%", height: "38%", background: "#E7E1D4" }}></i>
              </div>
              <div className="th" style={{ background: "#202124" }}>
                <i style={{ insetInline: "16%", top: "20%", height: "16%", background: "#FAFAFA" }}></i>
                <i style={{ insetInlineStart: "16%", top: "48%", width: "40%", height: "14%", background: "#83C5F2" }}></i>
                <i style={{ insetInlineEnd: "16%", bottom: "14%", width: "34%", height: "26%", background: "#353537" }}></i>
              </div>
              <div className="th" style={{ background: "#EBC9B1" }}>
                <i style={{ insetInline: "16%", top: "22%", height: "40%", background: "#F7EEE5" }}></i>
                <i style={{ insetInline: "16%", bottom: "14%", height: "16%", background: "#202124" }}></i>
              </div>
            </div>
          </div>
          <div className="fp fp-tool">
            <button className="ib" title={tt("fp.add")} aria-label={tt("fp.add")} type="button">
              <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
                <path d="M7.5 2.5V12.5M2.5 7.5H12.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </button>
            <span className="sep"></span>
            <button className="ib" title={tt("fp.blocks")} aria-label={tt("fp.blocks")} type="button">
              <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
                <path d="M7.5 1.5L13 4.5V10.5L7.5 13.5L2 10.5V4.5Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                <path d="M2 4.5L7.5 7.5L13 4.5M7.5 7.5V13.5" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
              </svg>
            </button>
            <button className="ib" title={tt("fp.layout")} aria-label={tt("fp.layout")} type="button">
              <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
                <rect x="2" y="2.5" width="11" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
                <path d="M2 6H13M7 6V12.5" stroke="currentColor" strokeWidth="1.4" />
              </svg>
            </button>
            <button className="ib" title={tt("fp.colors")} aria-label={tt("fp.colors")} type="button">
              <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
                <circle cx="5.2" cy="5.2" r="2.6" stroke="currentColor" strokeWidth="1.4" />
                <circle cx="9.8" cy="9.8" r="2.6" stroke="currentColor" strokeWidth="1.4" />
              </svg>
            </button>
            <span className="sep"></span>
            <button className="pub-btn" type="button">
              {tt("fp.pub")}
            </button>
          </div>
        </div>
      </div>

      {/* ── slide 2 ── */}
      <div className="pane pane-app s2">
        <div className="s2-text">
          <span className="eyebrow">
            <span>{tt("s2.eyebrow")}</span>
          </span>
          <h2>
            <span>{tt("s2.h2a")}</span>
            <br />
            <span className="sky">{tt("s2.h2b")}</span>
          </h2>
          <p>{tt("s2.sub")}</p>
          <div>
            <a className="btn btn-cta" href={ctaHref}>
              {tt("hero.cta")}
            </a>
          </div>
        </div>
        <div className="app" aria-hidden="true">
          <div className="app-title">
            <div className="traffic">
              <i></i>
              <i></i>
              <i></i>
            </div>
            <span className="tt">{tt("app.title")}</span>
            <span className="sp"></span>
          </div>
          <div className="app-body">
            <div className="app-side">
              <div className="h">{tt("app.pages")}</div>
              <div className="it act">
                <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                  <rect x="1.5" y="1.5" width="10" height="10" rx="2" stroke="currentColor" strokeWidth="1.3" />
                </svg>
                <span>{tt("app.home")}</span>
              </div>
              <div className="it">
                <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                  <rect x="1.5" y="1.5" width="10" height="10" rx="2" stroke="currentColor" strokeWidth="1.3" />
                </svg>
                <span>{tt("app.menu")}</span>
              </div>
              <div className="it">
                <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                  <rect x="1.5" y="1.5" width="10" height="10" rx="2" stroke="currentColor" strokeWidth="1.3" />
                </svg>
                <span>{tt("app.about")}</span>
              </div>
              <div className="it">
                <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                  <rect x="1.5" y="1.5" width="10" height="10" rx="2" stroke="currentColor" strokeWidth="1.3" />
                </svg>
                <span>{tt("app.contact")}</span>
              </div>
              <div className="h">{tt("app.sections")}</div>
              <div className="it">
                <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                  <path d="M3 2.5H10M3 6.5H10M3 10.5H7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                </svg>
                <span>{tt("app.header")}</span>
              </div>
              <div className="it">
                <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                  <path d="M3 2.5H10M3 6.5H10M3 10.5H7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                </svg>
                <span>{tt("app.hero")}</span>
              </div>
              <div className="it">
                <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                  <path d="M3 2.5H10M3 6.5H10M3 10.5H7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                </svg>
                <span>{tt("app.gallery")}</span>
              </div>
              <div className="it">
                <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                  <path d="M3 2.5H10M3 6.5H10M3 10.5H7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                </svg>
                <span>{tt("app.footer")}</span>
              </div>
            </div>
            <div className="app-canvas">
              <div className="mini-site">
                <div className="mini-nav">
                  <span className="md"></span>
                  <span className="ml">{tt("app.cafe")}</span>
                  <span className="mr">
                    <i></i>
                    <i></i>
                    <i></i>
                  </span>
                </div>
                <div className="mini-hero">
                  <span className="tag">{tt("app.tag")}</span>
                  <span className="l1"></span>
                  <span className="l2"></span>
                  <span className="b">
                    <i></i>
                  </span>
                </div>
                <div className="mini-cards">
                  <div className="c">
                    <div className="ph"></div>
                    <div className="l"></div>
                  </div>
                  <div className="c">
                    <div className="ph"></div>
                    <div className="l"></div>
                  </div>
                  <div className="c">
                    <div className="ph"></div>
                    <div className="l"></div>
                  </div>
                </div>
              </div>
            </div>
            <div className="app-insp">
              <div className="h">
                <span>{tt("app.inspTitle")}</span> <span>{tt("app.live")}</span>
              </div>
              <div className="fld">
                <label>{tt("app.fTitle")}</label>
                <div className="inp">{tt("app.fTitleV")}</div>
              </div>
              <div className="fld">
                <label>{tt("app.fFont")}</label>
                <div className="chips">
                  <span className="c sel">{tt("app.font1")}</span>
                  <span className="c">{tt("app.font2")}</span>
                </div>
              </div>
              <div className="fld">
                <label>{tt("app.fColor")}</label>
                <div className="dots">
                  <i className="sel" style={{ background: "#83C5F2" }}></i>
                  <i style={{ background: "#F7EEE5", border: "1px solid #E5DED7" }}></i>
                  <i style={{ background: "#202124" }}></i>
                  <i style={{ background: "#F2A0A0" }}></i>
                </div>
              </div>
              <button className="btn-agent" type="button">
                {tt("app.apply")}
              </button>
              <p className="insp-note">{tt("app.note")}</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
