import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { getStr, hexAlpha, sectionVariant } from "../helpers";
import { staggerStyle } from "../motion";

export function Contact({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const title = getStr(section, "title", "Contact");
  const subtitle = getStr(section, "subtitle");
  const email = getStr(section, "email");
  const phone = getStr(section, "phone");
  const address = getStr(section, "address");
  const hours = getStr(section, "hours");
  const variant = sectionVariant(section);
  const c = spec.brand.colors;

  const rows: [string, string][] = [
    ["Email", email],
    [spec.locale === "fa" ? "تلفن" : "Phone", phone],
    [spec.locale === "fa" ? "نشانی" : "Address", address],
    [spec.locale === "fa" ? "ساعات کاری" : "Hours", hours],
  ].filter((r): r is [string, string] => Boolean(r[1]));

  const infoCard = (label: string, value: string, i: number) => (
    <div key={label} className="sf-rv-i rounded-2xl p-5"
      style={{ background: c.surface, border: `1px solid ${hexAlpha(c.muted, 0.16)}`, ...staggerStyle(i) } as React.CSSProperties}>
      <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: c.secondary }}>{label}</p>
      <p className="mt-2 text-sm font-medium">{value}</p>
    </div>
  );

  const form = (
    <form className="rounded-2xl p-6" style={{ background: c.surface, border: `1px solid ${hexAlpha(c.muted, 0.16)}` }} action="#" method="post">
      <div className="grid gap-4 sm:grid-cols-2">
        <input required placeholder={spec.locale === "fa" ? "نام" : "Name"} className="h-11 rounded-xl px-3.5 text-sm outline-none" style={{ background: hexAlpha(c.muted, 0.08), border: `1px solid ${hexAlpha(c.muted, 0.2)}`, color: c.text }} />
        <input required type="email" placeholder={spec.locale === "fa" ? "ایمیل" : "Email"} className="h-11 rounded-xl px-3.5 text-sm outline-none" style={{ background: hexAlpha(c.muted, 0.08), border: `1px solid ${hexAlpha(c.muted, 0.2)}`, color: c.text }} />
      </div>
      <textarea required rows={4} placeholder={spec.locale === "fa" ? "پیام شما" : "Your message"} className="mt-4 w-full rounded-xl p-3.5 text-sm outline-none" style={{ background: hexAlpha(c.muted, 0.08), border: `1px solid ${hexAlpha(c.muted, 0.2)}`, color: c.text }} />
      <button type="submit" className="mt-4 inline-flex h-11 items-center rounded-xl px-6 text-sm font-semibold text-white"
        style={{ background: `linear-gradient(90deg, ${c.primary}, ${c.secondary})` }}>
        {spec.locale === "fa" ? "ارسال پیام" : "Send message"}
      </button>
    </form>
  );

  const heading = (
    <div className="mx-auto max-w-2xl text-center">
      <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
      {subtitle ? <p className="mt-4 text-base" style={{ color: c.muted }}>{subtitle}</p> : null}
    </div>
  );

  if (variant === "split") {
    // Info column left, form right.
    return (
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
            {subtitle ? <p className="mt-4 text-base" style={{ color: c.muted }}>{subtitle}</p> : null}
            <div className="mt-8 space-y-4">
              {rows.map(([label, value], i) => infoCard(label, value, i))}
            </div>
          </div>
          {form}
        </div>
      </section>
    );
  }

  // form (default — centered info grid + form below)
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      {heading}
      <div className="mx-auto mt-10 grid max-w-3xl gap-4 sm:grid-cols-2">
        {rows.map(([label, value], i) => infoCard(label, value, i))}
      </div>
      <div className="sf-rv mx-auto mt-8 max-w-3xl">{form}</div>
    </section>
  );
}
