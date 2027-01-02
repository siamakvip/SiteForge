# Showcase Production Playbook

> فرایند کامل تولید یک Showcase از ایده تا انتشار. این فایل + کاتالوگ + DESIGN_RULES فقطِ دانش لازم برای تولید هفتگی است؛ یک ایجنت تازه با خواندن این‌ها می‌تواند بدون مرور مکالمه ادامه دهد.

## ۰. نقشهٔ کلی

```
ایده (کاتالوگ) → بریف → دارایی (تصویر/فونت) → پیاده‌سازی → tsc + build مرکزی
→ qa سه عرض → رفع → اسکرین‌شات → صفحهٔ معرفی در SiteForge (JSON + seed)
→ ثبت کاتالوگ/Learnings → commit + push بلافاصله
```

## ۱. انتخاب ایده (ضدتکرار)

1. `SHOWCASE_CATALOG.md` را بخوان: صنعت‌های اشغال‌شده، ماتریس سبک، ستون صفحات.
2. یک **صنعت تکرارنشده** + ترکیب‌بندی متفاوت انتخاب کن؛ دو سایت هم‌زمان palette خویشاوند + Layout مشترک نداشته باشند.
3. برند فرضی کامل شود: نام، شهر/بازار، مخاطب، لحن، مزیت واقعی‌نما.

## ۲. نوشتن بریف (`docs/showcase/briefs/<id>.md`)

قالب اجباری: داستان برند + لحن | پالت hex دقیق | جفت‌فونت | جهت‌گیری طراحی | فهرست صفحات با بخش‌ها | تعامل‌های الزامی با رفتار Demo Flow | تصاویر (فایل + توضیح) | metadata نمونه | Do/Don't اختصاصی.

## ۳. دارایی‌ها

- تصاویر: `scripts/images/<id>.json` → `node scripts/gen-images.mjs scripts/images/<id>.json` → `python3 scripts/optimize.py public/img/<id>`. **توجه: API تصویر فقط یک درخواست هم‌زمان می‌پذیرد — همیشه sequential.** سایزهای مجاز: 1024x1024, 768x1344, 864x1152, 1344x768, 1152x864.
- فونت جدید فقط اگر در مخزن نیست؛ همیشه woff2 + ثبت در LICENSES.md.

## ۴. پیاده‌سازی (قواعد ایجنت سایت)

- فقط این مسیرها: `src/app/(<id>)/`، `src/sites/<id>/`؛ هیچ ویرایش مشترک.
- root layout با `<html lang dir>` + wrapper `.s-<alias>`؛ صفحات با metadata.
- کیت مشترک از `@/lib/ui` + `@/lib/demo`؛ server components `toFa` از `@/lib/fa`.
- Demo Flow واقعی با localStorage؛ خط «سایت نمایشی» در فوتر (DemoFooter).
- `npx tsc --noEmit` تا سبز؛ **هیچ‌وقت build/dev موازی** (فقط مرکزی).

## ۵. بیلد و QA مرکزی

```bash
cd showcases && npm run build
node scripts/qa.mjs --site <id>     # سه عرض؛ باید صفر خطا
```

## ۶. اسکرین‌شات رسمی

```bash
node scripts/shoot.mjs --site <id>          # با اسکرول تدریجی برای Revealها
python3 scripts/optimize.py public/shots/<id> --wide
```

## ۷. صفحهٔ معرفی در SiteForge

1. `content/showcase/<id>.json` (schema در `src/lib/showcase-content.ts`). **دوزبانه بودن اجباری است — هیچ دمویی تک‌زبانه منتشر نمی‌شود:** علاوه بر فیلدهای زبانِ خودِ سایت، بلاک `translations` برای زبان دیگر (fa↔en: industry/tagline/story/designDirection/features/tags) و `brandEn` برای برندهای فارسی بنویس. قانون: **هر دمو باید در همهٔ زبان‌های فعال SiteForge کامل و کامل‌باشد؛ ولی «نمایشِ گرید» بر اساس زبانِ ساخته‌شدنِ دمو فیلتر می‌شود (0.19.3)** — `/fa/showcase` فقط دموهای فارسی و `/en/showcase` فقط دموهای انگلیسی نشان می‌دهد (تست `lang` در JSON)، با یک نوتِ لینک‌دار به صفحهٔ زبان دیگر. کپی معرفی در هر دو لوکِل کامل ترجمه می‌شود. قفلِ خودکار: تست `tests/unit/showcase-bilingual.test.ts` (باید سبز شود — شامل قرارداد `demoUrl === /demos/<id>/`) و چک‌های e2e-smoke (شمارش دقیق کارت هر لوکِل بر اساس JSONها). اسکریپت `gen-sf-content.mjs` هنگام بازتولید، بلاک دوزبانهٔ موجود را حفظ می‌کند و `demoUrl` را `/demos/<id>/` می‌نویسد.
2. ردیف `Showcase` در `prisma/seed.ts` (kind:"template" + bizType + templatePages) — upsert موجود.
3. `/fa/showcase/<id>` و `/en/showcase/<id>` را در مرورگر چک کن — هر دو باید کاملاً هم‌زبان صفحه باشند؛ `demoUrl` باید همان origin باشد (ممنوع: URL دموی بیرونی مثل zai-ai.site).

## ۸. ثبت و انتشار

- **بیلد و جابه‌جایی دمو (0.19.3):** `cd showcases && npm run build` سپس `node scripts/relocate.mjs` — خروجی `out/` به `public/demos/` اصلی‌سایت منتقل و همهٔ ارجاع‌های ریشه‌محور به `/demos/…` بازنویسی می‌شود (اسکریپت با گیت چپ‌نشدن ارجاع، exit 1 می‌دهد). `public/demos/` کامیت می‌شود تا در دیپلوی Plesk داخل docroot باشد و nginx استاتیک سرو کند؛ route handler `/demos/[...path]` هم برای next start/dev fallback دارد.
- کاتالوگ + LEARNINGS به‌روز؛ commit + **push فوری به origin/main** (نه انتهای پروژه!). سپس **برنچ dev را هم به‌روز کن** — سرور لایو burya.ir از dev دیپلوی می‌شود: `git push origin origin/main:refs/heads/dev` (فقط اگر dev ancestor باشد؛ وگرنه merge کن).

## ۹. حلقهٔ هفتگی

Skill `showcase-factory`: کاتالوگ → ۱۰ ایدهٔ تکرارنشده → بریف → تولید در موج‌های ۵تایی → QA/شات مرکزی → صفحات معرفی → push. هیچ گامی به حافظهٔ مکالمه وابسته نیست.
