// newsletter-form widget — controlled email capture (ENGINE-PIVOT §3 v1).
// Submissions POST to /api/public/newsletter and land in NewsletterSubscriber
// (owner dashboard inbox, subscribers tab). Duplicate emails are idempotent.

import { escapeHtml, strProp } from "@/widgets/html";
import type { WidgetDef, WidgetRenderCtx } from "@/widgets/types";

type Props = {
  heading?: string;
  placeholder?: string;
  submitLabel?: string;
};

const STR = {
  en: {
    emailPh: "you@example.com",
    submit: "Subscribe",
    sending: "Sending…",
    success: "You are subscribed — thank you!",
    error: "Something went wrong — please try again.",
    invalid: "Please enter a valid email address.",
    preview: "Preview mode — the form activates after the site is published.",
  },
  fa: {
    emailPh: "you@example.com",
    submit: "عضویت در خبرنامه",
    sending: "در حال ارسال…",
    success: "عضویت شما ثبت شد — سپاسگزاریم!",
    error: "خطایی رخ داد — لطفاً دوباره تلاش کنید.",
    invalid: "لطفاً یک ایمیل معتبر وارد کنید.",
    preview: "حالت پیش‌نمایش — فرم پس از انتشار سایت فعال می‌شود.",
  },
} as const;

function validate(raw: unknown): Props {
  const r = (raw ?? {}) as Record<string, unknown>;
  return {
    heading: strProp(r.heading, 200),
    placeholder: strProp(r.placeholder, 120),
    submitLabel: strProp(r.submitLabel, 100),
  };
}

function render(props: Props, ctx: WidgetRenderCtx): string {
  const s = STR[ctx.locale];
  const id = `sfw-nl-${ctx.widgetId.replace(/[^\w-]/g, "")}`;
  const submit = props.submitLabel ?? s.submit;
  const placeholder = props.placeholder ?? s.emailPh;
  const disabled = ctx.preview || !ctx.publicSlug;

  const form = `
<form id="${id}" class="sfw-nl-form" novalidate${disabled ? ' data-sf-disabled="1"' : ""}>
  <input class="sfw-nl-input" name="email" type="email" required maxlength="200" placeholder="${escapeHtml(placeholder)}" aria-label="${s.emailPh}"${disabled ? " disabled" : ""}>
  <input name="hp" type="text" value="" tabindex="-1" autocomplete="off" aria-hidden="true" class="sfw-hp">
  <button type="submit" class="sfw-btn"${disabled ? " disabled" : ""}>${escapeHtml(submit)}</button>
  <p class="sfw-status" data-sf-status hidden></p>
</form>`;

  const js = disabled
    ? ""
    : `<script>
(function(){
  var f = document.getElementById(${JSON.stringify(id)});
  if (!f) return;
  var st = f.querySelector("[data-sf-status]");
  var btn = f.querySelector("button[type=submit]");
  f.addEventListener("submit", function(e){
    e.preventDefault();
    if (f.querySelector('[name="hp"]').value) return; // honeypot
    var email = f.querySelector('[name="email"]').value.trim();
    if (!/.+@.+\\..+/.test(email)) { st.textContent = ${JSON.stringify(s.invalid)}; st.hidden = false; return; }
    btn.disabled = true; btn.textContent = ${JSON.stringify(s.sending)};
    st.hidden = true;
    fetch("/api/public/newsletter", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        publicSlug: ${JSON.stringify(ctx.publicSlug ?? "")},
        pageSlug: ${JSON.stringify(ctx.pageSlug)},
        email: email, hp: ""
      })
    }).then(function(r){
      if (r.status === 204) { st.textContent = ${JSON.stringify(s.success)}; st.hidden = false; f.reset(); }
      else { st.textContent = ${JSON.stringify(s.error)}; st.hidden = false; }
    }).catch(function(){
      st.textContent = ${JSON.stringify(s.error)}; st.hidden = false;
    }).finally(function(){ btn.disabled = false; btn.textContent = ${JSON.stringify(submit)}; });
  });
})();
</script>`;

  const css = `<style>
.sfw-nl{max-width:560px;margin-inline:auto}
.sfw-nl-form{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.sfw-nl-input{flex:1 1 220px;min-width:0;box-sizing:border-box;padding:.7em .9em;border-radius:var(--sf-radius,10px);border:1px solid color-mix(in srgb,var(--sf-text,#e2e8f0) 25%,transparent);background:color-mix(in srgb,var(--sf-surface,#ffffff) 92%,transparent);color:var(--sf-text,#0f172a);font:inherit}
.sfw-nl-input:focus{outline:2px solid var(--sf-primary,#6366f1);outline-offset:1px}
.sfw-btn{padding:.7em 1.4em;border:0;border-radius:var(--sf-radius,10px);background:var(--sf-primary,#6366f1);color:var(--sf-btn-text,#fff);font:inherit;font-weight:600;cursor:pointer}
.sfw-btn:disabled{opacity:.6;cursor:wait}
.sfw-hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
.sfw-status{flex-basis:100%;margin:0;font-size:.9rem;color:var(--sf-text,#0f172a)}
.sfw-note{margin:8px 0 0;font-size:.8rem;color:var(--sf-muted,#64748b)}
</style>`;

  return `${css}
<div class="sfw-nl">
  ${props.heading ? `<h2>${escapeHtml(props.heading)}</h2>` : ""}
  ${form}
  ${disabled ? `<p class="sfw-note">${s.preview}</p>` : ""}
</div>
${js}`;
}

export const newsletterFormWidget: WidgetDef = {
  name: "newsletter-form",
  label: { en: "Newsletter signup", fa: "فرم خبرنامه" },
  planHint: {
    en: "Email newsletter signup — subscribers are stored per site in the dashboard.",
    fa: "عضویت در خبرنامه ایمیل — مشترکان در داشبورد هر سایت ذخیره می‌شوند.",
  },
  validateProps: validate as unknown as WidgetDef["validateProps"],
  render: (props, ctx) => render(validate(props) as Props, ctx),
};
