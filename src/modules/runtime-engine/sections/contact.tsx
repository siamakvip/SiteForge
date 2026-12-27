import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { getStr, hexAlpha } from "../helpers";

export function Contact({ section, spec }: { section: SiteSpecSection; spec: SiteSpec }) {
  const title = getStr(section, "title", "Contact");
  const subtitle = getStr(section, "subtitle");
  const email = getStr(section, "email");
  const phone = getStr(section, "phone");
  const address = getStr(section, "address");
  const hours = getStr(section, "hours");

  const rows: [string, string][] = [
    ["Email", email],
    [spec.locale === "fa" ? "تلفن" : "Phone", phone],
    [spec.locale === "fa" ? "نشانی" : "Address", address],
    [spec.locale === "fa" ? "ساعات کاری" : "Hours", hours],
  ].filter((r): r is [string, string] => Boolean(r[1]));

  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      <div className="mx-auto max-w-2xl text-center">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
        {subtitle ? <p className="mt-4 text-base" style={{ color: spec.brand.colors.muted }}>{subtitle}</p> : null}
      </div>
      <div className="mx-auto mt-10 grid max-w-3xl gap-4 sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label} className="rounded-2xl p-5" style={{ background: spec.brand.colors.surface, border: `1px solid ${hexAlpha(spec.brand.colors.muted, 0.16)}` }}>
            <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: spec.brand.colors.secondary }}>{label}</p>
            <p className="mt-2 text-sm font-medium">{value}</p>
          </div>
        ))}
        {rows.length === 0 ? (
          // Mock-generated sites leave contact fields empty on purpose (no
          // fabricated data) — show an honest hint instead of an empty block.
          <div className="rounded-2xl p-5 sm:col-span-2" style={{ background: hexAlpha(spec.brand.colors.muted, 0.06), border: `1px dashed ${hexAlpha(spec.brand.colors.muted, 0.3)}` }}>
            <p className="text-sm" style={{ color: spec.brand.colors.muted }}>
              {spec.locale === "fa"
                ? "اطلاعات تماس هنوز ثبت نشده است — ایمیل، تلفن و نشانی را از مدیریت محتوا یا چت ویرایش اضافه کنید."
                : "Contact details are not set yet — add your email, phone and address from the content manager or the edit chat."}
            </p>
          </div>
        ) : null}
      </div>
      <form className="mx-auto mt-8 max-w-3xl rounded-2xl p-6" style={{ background: spec.brand.colors.surface, border: `1px solid ${hexAlpha(spec.brand.colors.muted, 0.16)}` }} action="#" method="post">
        <div className="grid gap-4 sm:grid-cols-2">
          <input required placeholder={spec.locale === "fa" ? "نام" : "Name"} className="h-11 rounded-xl px-3.5 text-sm outline-none" style={{ background: hexAlpha(spec.brand.colors.muted, 0.08), border: `1px solid ${hexAlpha(spec.brand.colors.muted, 0.2)}`, color: spec.brand.colors.text }} />
          <input required type="email" placeholder={spec.locale === "fa" ? "ایمیل" : "Email"} className="h-11 rounded-xl px-3.5 text-sm outline-none" style={{ background: hexAlpha(spec.brand.colors.muted, 0.08), border: `1px solid ${hexAlpha(spec.brand.colors.muted, 0.2)}`, color: spec.brand.colors.text }} />
        </div>
        <textarea required rows={4} placeholder={spec.locale === "fa" ? "پیام شما" : "Your message"} className="mt-4 w-full rounded-xl p-3.5 text-sm outline-none" style={{ background: hexAlpha(spec.brand.colors.muted, 0.08), border: `1px solid ${hexAlpha(spec.brand.colors.muted, 0.2)}`, color: spec.brand.colors.text }} />
        <button type="submit" className="mt-4 inline-flex h-11 items-center rounded-xl px-6 text-sm font-semibold text-white"
          style={{ background: `linear-gradient(90deg, ${spec.brand.colors.primary}, ${spec.brand.colors.secondary})` }}>
          {spec.locale === "fa" ? "ارسال پیام" : "Send message"}
        </button>
      </form>
    </section>
  );
}
