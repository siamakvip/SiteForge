// Motion library — CSS-only reveal/hover effects driven by brand.motion.
// No JS: scroll-reveal uses native scroll-driven animations (animation-timeline:
// view()) behind @supports, so unsupported browsers simply render static
// content. `prefers-reduced-motion` always disables everything.
//
// Levels (set as data-motion on the [data-sf] root):
//   subtle   — short fades, no idle decoration
//   standard — default; reveals + hover lift
//   lively   — longer travel, staggered items, gradient drift on the hero glow

import type { MotionLevel, SiteSpec } from "@/modules/ai-gateway/spec";

export const DEFAULT_MOTION: MotionLevel = "standard";

export function motionOf(spec: SiteSpec): MotionLevel {
  return spec.brand.motion ?? DEFAULT_MOTION;
}

/** Per-item stagger helper: merges a CSS custom property --i into item styles. */
export function staggerStyle(index: number, extra?: React.CSSProperties): React.CSSProperties {
  return { ...(extra ?? {}), ["--i" as string]: String(index) } as React.CSSProperties;
}

export const MOTION_CSS = `
[data-sf][data-motion="subtle"]{--sf-mo-dur:.35s;--sf-mo-dist:8px;}
[data-sf][data-motion="standard"]{--sf-mo-dur:.55s;--sf-mo-dist:18px;}
[data-sf][data-motion="lively"]{--sf-mo-dur:.75s;--sf-mo-dist:30px;}
[data-sf] .sf-rv,[data-sf] .sf-rv-i{opacity:1;}
@supports (animation-timeline: view()){
  [data-sf][data-motion] .sf-rv{
    animation:sf-reveal-up both ease-out;animation-timeline:view();
    animation-range:entry 0% entry 45%;
  }
  /* Items fade only — no transform, so card hover-lift keeps working. */
  [data-sf][data-motion="standard"] .sf-rv-i,
  [data-sf][data-motion="lively"] .sf-rv-i{
    animation:sf-reveal-fade both ease-out;animation-timeline:view();
    animation-range:entry calc(4% + 7% * var(--i,0)) entry calc(48% + 7% * var(--i,0));
  }
}
@keyframes sf-reveal-up{
  from{opacity:0;transform:translateY(var(--sf-mo-dist,16px));}
  to{opacity:1;transform:none;}
}
@keyframes sf-reveal-fade{
  from{opacity:0;}
  to{opacity:1;}
}
/* Idle decoration — lively only (CSS keyframes, no JS timers). */
@supports (animation-timeline: view()){
  [data-sf][data-motion="lively"] .sf-drift{animation:sf-drift 14s ease-in-out infinite;}
  [data-sf][data-motion="lively"] .sf-btn-glow{animation:sf-glow 5s ease-in-out infinite;}
}
@keyframes sf-drift{0%,100%{transform:translate(0,0) scale(1);}50%{transform:translate(3%,-4%) scale(1.06);}}
@keyframes sf-glow{0%,100%{box-shadow:0 10px 30px var(--sf-glow,rgba(99,102,241,.35));}50%{box-shadow:0 14px 44px var(--sf-glow,rgba(99,102,241,.5));}}
@media (prefers-reduced-motion: reduce){
  [data-sf] .sf-rv,[data-sf] .sf-rv-i,[data-sf] .sf-drift,[data-sf] .sf-btn-glow{animation:none !important;opacity:1 !important;transform:none !important;}
}
`.trim();
