// slider widget — controlled image/caption carousel (ENGINE-PIVOT §3 v1).
// Images are restricted to platform media paths (/api/media/<id>) by the
// validator; slides without an image render a deterministic gradient, so the
// widget is always sanitizer-safe by construction.

import { boolProp, clampInt, escapeHtml, mediaPathProp, strProp } from "@/widgets/html";
import type { WidgetDef, WidgetRenderCtx } from "@/widgets/types";

type Slide = { image?: string; title?: string; caption?: string };
type Props = { slides: Slide[]; autoplay: boolean; interval: number };

const GRADIENTS = [
  ["var(--sf-primary,#6366f1)", "var(--sf-secondary,#22d3ee)"],
  ["var(--sf-secondary,#22d3ee)", "var(--sf-primary,#6366f1)"],
  ["color-mix(in srgb,var(--sf-primary,#6366f1) 70%, #000)", "var(--sf-secondary,#22d3ee)"],
  ["var(--sf-secondary,#22d3ee)", "color-mix(in srgb,var(--sf-primary,#6366f1) 70%, #000)"],
];

function validate(raw: unknown): Props {
  const r = (raw ?? {}) as Record<string, unknown>;
  const rawSlides = Array.isArray(r.slides) ? r.slides.slice(0, 12) : [];
  const slides: Slide[] = rawSlides
    .map((s) => {
      const o = (s ?? {}) as Record<string, unknown>;
      return {
        image: mediaPathProp(o.image),
        title: strProp(o.title, 120),
        caption: strProp(o.caption, 300),
      };
    })
    .filter((s) => s.image || s.title || s.caption);
  return {
    slides,
    autoplay: boolProp(r.autoplay, true),
    interval: clampInt(r.interval, 3000, 10_000, 5000),
  };
}

function slideHtml(s: Slide, i: number): string {
  const bg = s.image
    ? `background-image:url('${escapeHtml(s.image)}')`
    : `background:linear-gradient(135deg,${GRADIENTS[i % GRADIENTS.length][0]},${GRADIENTS[i % GRADIENTS.length][1]})`;
  const overlay = s.image ? `<div class="sfw-slide-overlay"></div>` : "";
  const text =
    s.title || s.caption
      ? `<div class="sfw-slide-text">${s.title ? `<h3>${escapeHtml(s.title)}</h3>` : ""}${s.caption ? `<p>${escapeHtml(s.caption)}</p>` : ""}</div>`
      : "";
  return `<div class="sfw-slide" data-sf-slide="${i}" style="${bg}" role="group" aria-label="${i + 1}">${overlay}${text}</div>`;
}

function render(props: Props, ctx: WidgetRenderCtx): string {
  const id = `sfw-sl-${ctx.widgetId.replace(/[^\w-]/g, "")}`;
  const slides = props.slides;

  // Fewer than 2 slides → a graceful static banner (no controls, no JS).
  if (slides.length < 2) {
    const s = slides[0];
    if (!s) return "";
    return `<div class="sfw-slider sfw-static" id="${id}">${slideHtml(s, 0)}</div>${cssBlock}`;
  }

  const dots = slides
    .map((_, i) => `<button type="button" class="sfw-dot" data-sf-dot="${i}" aria-label="${i + 1}"></button>`)
    .join("");

  const js = ctx.preview
    ? ""
    : `<script>
(function(){
  var root = document.getElementById(${JSON.stringify(id)});
  if (!root) return;
  var slides = root.querySelectorAll("[data-sf-slide]");
  var dots = root.querySelectorAll("[data-sf-dot]");
  var cur = 0, timer = null;
  function show(i){
    cur = (i + slides.length) % slides.length;
    slides.forEach(function(el, j){ el.classList.toggle("sfw-active", j === cur); });
    dots.forEach(function(el, j){ el.classList.toggle("sfw-on", j === cur); });
  }
  function play(){ if (${props.autoplay ? "true" : "false"}) timer = setInterval(function(){ show(cur + 1); }, ${props.interval}); }
  root.querySelector("[data-sf-prev]").addEventListener("click", function(){ show(cur - 1); restart(); });
  root.querySelector("[data-sf-next]").addEventListener("click", function(){ show(cur + 1); restart(); });
  dots.forEach(function(el, i){ el.addEventListener("click", function(){ show(i); restart(); }); });
  function restart(){ if (timer) clearInterval(timer); play(); }
  root.addEventListener("mouseenter", function(){ if (timer) clearInterval(timer); });
  root.addEventListener("mouseleave", restart);
  show(0); play();
})();
</script>`;

  return `<div class="sfw-slider" id="${id}">
  <div class="sfw-track">${slides.map(slideHtml).join("\n")}</div>
  <button type="button" class="sfw-arrow" data-sf-prev aria-label="prev">&#8249;</button>
  <button type="button" class="sfw-arrow" data-sf-next aria-label="next">&#8250;</button>
  <div class="sfw-dots">${dots}</div>
</div>
${cssBlock}
${js}`;
}

const cssBlock = `<style>
.sfw-slider{position:relative;overflow:hidden;border-radius:var(--sf-radius,10px);aspect-ratio:16/9;background:var(--sf-surface,#0f172a)}
.sfw-static{aspect-ratio:21/9}
.sfw-track{position:absolute;inset:0}
.sfw-slide{position:absolute;inset:0;background-size:cover;background-position:center;opacity:0;transition:opacity .5s ease}
.sfw-slide.sfw-active{opacity:1}
.sfw-slide-overlay{position:absolute;inset:0;background:linear-gradient(to top,color-mix(in srgb,var(--sf-bg,#0f172a) 75%,transparent),transparent 55%)}
.sfw-slide-text{position:absolute;inset-inline:1.2rem;bottom:1rem;color:#fff}
.sfw-slide-text h3{margin:0 0 .2em;font-size:1.3rem;text-shadow:0 1px 8px rgba(0,0,0,.5)}
.sfw-slide-text p{margin:0;font-size:.95rem;opacity:.9;text-shadow:0 1px 6px rgba(0,0,0,.5)}
.sfw-arrow{position:absolute;top:50%;transform:translateY(-50%);z-index:2;width:36px;height:36px;border:0;border-radius:999px;background:color-mix(in srgb,#000 45%,transparent);color:#fff;font-size:1.4rem;line-height:1;cursor:pointer;opacity:.85}
.sfw-arrow:hover{opacity:1}
.sfw-arrow[data-sf-prev]{inset-inline-start:.6rem}
.sfw-arrow[data-sf-next]{inset-inline-end:.6rem}
.sfw-dots{position:absolute;bottom:.7rem;inset-inline:0;display:flex;gap:6px;justify-content:center;z-index:2}
.sfw-dot{width:9px;height:9px;padding:0;border:0;border-radius:999px;background:color-mix(in srgb,#fff 55%,transparent);cursor:pointer}
.sfw-dot.sfw-on{background:#fff}
</style>`;

export const sliderWidget: WidgetDef = {
  name: "slider",
  label: { en: "Image slider", fa: "اسلایدر تصاویر" },
  planHint: {
    en: "An image/caption carousel — slides come from the site's media assets or gradients.",
    fa: "کاروسل تصویر/کپشن — اسلایدها از رسانه‌های سایت یا گرادیان می‌آیند.",
  },
  validateProps: validate as unknown as WidgetDef["validateProps"],
  render: (props, ctx) => render(validate(props) as Props, ctx),
};
