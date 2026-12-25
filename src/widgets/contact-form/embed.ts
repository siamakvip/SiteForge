// contact-form widget — the controlled contact form (ENGINE-PIVOT §3 v1).
// Submissions POST to the platform's standard endpoint /api/public/contact
// and land in FormSubmission (owner inbox + email notification). The agent
// cannot change the endpoint, the fields or the honeypot — dashboard
// consistency is a platform guarantee, not an agent promise.

import { escapeHtml, strProp } from "@/widgets/html";
import type { WidgetDef, WidgetRenderCtx } from "@/widgets/types";

type Props = {
  heading?: string;
  submitLabel?: string;
  successMessage?: string;
};

const STR = {
  en: {
    name: "Name",
    namePh: "Your name",
    email: "Email",
    emailPh: "you@example.com",
    message: "Message",
    messagePh: "How can we help?",
    submit: "Send message",
    sending: "Sending…",
    success: "Thank you — your message has been received.",
    error: "Something went wrong — please try again.",
    preview: "Preview mode — the form activates after the site is published.",
  },
  fa: {
    name: "نام",
    namePh: "نام شما",
    email: "ایمیل",
    emailPh: "you@example.com",
    message: "پیام",
    messagePh: "چطور می‌توانیم کمک کنیم؟",
    submit: "ارسال پیام",
    sending: "در حال ارسال…",
    success: "سپاسگزاریم — پیام شما دریافت شد.",
    error: "خطایی رخ داد — لطفاً دوباره تلاش کنید.",
    preview: "حالت پیش‌نمایش — فرم پس از انتشار سایت فعال می‌شود.",
  },
} as const;

function validate(raw: unknown): Props {
  const r = (raw ?? {}) as Record<string, unknown>;
  return {
    heading: strProp(r.heading, 200),
    submitLabel: strProp(r.submitLabel, 100),
    successMessage: strProp(r.successMessage, 300),
  };
}

function render(props: Props, ctx: WidgetRenderCtx): string {
  const s = STR[ctx.locale];
  const id = `sfw-cf-${ctx.widgetId.replace(/[^\w-]/g, "")}`;
  const submit = props.submitLabel ?? s.submit;
  const success = props.successMessage ?? s.success;
  const disabled = ctx.preview || !ctx.publicSlug;

  const form = `
<form id="${id}" class="sfw-cf-form" novalidate${disabled ? ' data-sf-disabled="1"' : ""}>
  <div class="sfw-field"><label for="${id}-name">${s.name}</label>
    <input id="${id}-name" name="name" type="text" required maxlength="120" placeholder="${s.namePh}"${disabled ? " disabled" : ""}></div>
  <div class="sfw-field"><label for="${id}-email">${s.email}</label>
    <input id="${id}-email" name="email" type="email" required maxlength="200" placeholder="${s.emailPh}"${disabled ? " disabled" : ""}></div>
  <div class="sfw-field"><label for="${id}-message">${s.message}</label>
    <textarea id="${id}-message" name="message" rows="4" required maxlength="4000" placeholder="${s.messagePh}"${disabled ? " disabled" : ""}></textarea></div>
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
    var d = {
      publicSlug: ${JSON.stringify(ctx.publicSlug ?? "")},
      pageSlug: ${JSON.stringify(ctx.pageSlug)},
      name: f.querySelector('[name="name"]').value.trim(),
      email: f.querySelector('[name="email"]').value.trim(),
      message: f.querySelector('[name="message"]').value.trim(),
      hp: ""
    };
    if (!d.name || !d.email || !d.message) return;
    btn.disabled = true; btn.textContent = ${JSON.stringify(s.sending)};
    st.hidden = true;
    fetch("/api/public/contact", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(d)
    }).then(function(r){
      if (r.status === 204) { st.textContent = ${JSON.stringify(success)}; st.hidden = false; f.reset(); }
      else { st.textContent = ${JSON.stringify(s.error)}; st.hidden = false; }
    }).catch(function(){
      st.textContent = ${JSON.stringify(s.error)}; st.hidden = false;
    }).finally(function(){ btn.disabled = false; btn.textContent = ${JSON.stringify(submit)}; });
  });
})();
</script>`;

  const css = `<style>
.sfw-cf{max-width:560px;margin-inline:auto}
.sfw-cf-form{display:grid;gap:14px}
.sfw-field{display:grid;gap:6px}
.sfw-field label{font-size:.85rem;color:var(--sf-muted,#64748b)}
.sfw-field input,.sfw-field textarea{width:100%;box-sizing:border-box;padding:.7em .9em;border-radius:var(--sf-radius,10px);border:1px solid color-mix(in srgb,var(--sf-text,#e2e8f0) 25%,transparent);background:color-mix(in srgb,var(--sf-surface,#ffffff) 92%,transparent);color:var(--sf-text,#0f172a);font:inherit}
.sfw-field input:focus,.sfw-field textarea:focus{outline:2px solid var(--sf-primary,#6366f1);outline-offset:1px}
.sfw-btn{justify-self:start;padding:.7em 1.6em;border:0;border-radius:var(--sf-radius,10px);background:var(--sf-primary,#6366f1);color:var(--sf-btn-text,#fff);font:inherit;font-weight:600;cursor:pointer}
.sfw-btn:disabled{opacity:.6;cursor:wait}
.sfw-hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
.sfw-status{margin:0;font-size:.9rem;color:var(--sf-text,#0f172a)}
.sfw-note{margin:8px 0 0;font-size:.8rem;color:var(--sf-muted,#64748b)}
</style>`;

  return `${css}
<div class="sfw-cf">
  ${props.heading ? `<h2>${escapeHtml(props.heading)}</h2>` : ""}
  ${form}
  ${disabled ? `<p class="sfw-note">${s.preview}</p>` : ""}
</div>
${js}`;
}

export const contactFormWidget: WidgetDef = {
  name: "contact-form",
  label: { en: "Contact form", fa: "فرم تماس" },
  planHint: {
    en: "A working contact form — submissions land in the owner's dashboard inbox.",
    fa: "فرم تماس واقعی — پیام‌ها به صندوق ورودی داشبورد مالک می‌روند.",
  },
  validateProps: validate as unknown as WidgetDef["validateProps"],
  render: (props, ctx) => render(validate(props) as Props, ctx),
};
