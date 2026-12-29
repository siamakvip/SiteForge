# STATIC-ENGINE (ENGINE-PIVOT P2)

> موتور استاتیک — ایجنت به‌جای رندرر ثابت ۱۴-sectionی، HTML/CSS/JS واقعی می‌نویسد.
> سند مادر: docs/ENGINE-PIVOT.md §2/§4/§5. وضعیت: P2 انجام شد (2026-12-25).

## ۱. جریان ساخت

```
SiteBlueprint (engine="static")
      │  enqueueBuild → فازها از روی engine انتخاب می‌شوند
      ▼
static-runner.ts  (فازها: analyze → design → pages → sanitize → assemble)
  design:  gatewayStaticDesign  → یک stylesheet مشترک (assets/styles.css) + js اختیاری
  pages:   gatewayStaticPage    → یک سند HTML کامل برای هر صفحه (concurrency 3)
  sanitize: سانیتایزر روی همه خروجی‌ها (idempotent، دوبار — داخل gateway و داخل runner)
  assemble: assembleBundle → SiteBundle → commitSpec (دفتر append-only)
      ▼
Site.bundleJson (mirror) + SiteVersion.bundle (snapshot per version)
```

## ۲. قرارداد SiteBundle (`src/modules/bundle/contract.ts`)

- `bundleVersion: 1`، `engine: "static"`، `entry: "pages/<home>.html"`.
- `files[]`: `{ path, mime, bytes, hash(sha256), content }` — مسیرهای مجاز: `pages/<slug>.html`,
  `assets/styles.css`, `assets/app.js`. مسیر با `..`/absolute/کاراکتر کنترلی رد می‌شود.
- `contentHash`: sha256 روی «path:hash»های مرتب‌شده — تشخیص تغییر بین نسخه‌ها.
- `sanitizeBundle()` هر payload ذخیره‌شده را اعتبارسنجی می‌کند (hash ناسازگار = رد).

## ۳. سانیتایزر (`src/modules/bundle/sanitize.ts`)

مجاز (آزاد کامل): inline `<script>`، event handlerها، CSS دلخواه.
حذف: `<script src="https://...">`، `<link href="https://...">`، `<img src="https://...">`،
iframe خارجی، `<base>`، `<meta http-equiv=refresh>`، `href="javascript:..."`،
در CSS: `@import` خارجی و `url(https://...)`. فقط `data:` و مسیرهای نسبی و
`/api/media/<id>` باقی می‌مانند. fetch/XHR خارجی = کار VERIFY (P4، رندر headless).

## ۴. سرو از bundle (`src/modules/bundle/serve.ts` + `view.tsx`)

سند هر صفحه به سه بخش split می‌شود:
- `styles` → تگ‌های `<style>` + inline شدن `assets/styles.css` که لینک شده؛
- `body` → محتوای `<body>` با `dangerouslySetInnerHTML`؛
- `scripts` → به‌صورت تگ `<script>` واقعی بعد از body (inline + inline شدن `assets/app.js`).
- `dir`/`lang` از تگ `<html>` سند گرفته و روی wrapper اعمال می‌شود (RTL فارسی).

لینک داخلی طبق قرارداد (`href="slug"` یا `"slug.html"`) به prefix سطح سرو rewrite می‌شود:
`/s/{publicSlug}/about`، `/preview/{owner}/{slug}/about`، و روی host اختصاصی `/about`.
سطح سرو: preview (با ChatPanel مالک) و public (با TrackView + فرم گزارش تخلف).
SEO متادیتای هر صفحه از blueprint page seo خوانده می‌شود.

## ۵. قرارداد CSS مشترک (`src/modules/bundle/tokens-css.ts`)

هر stylesheet (ایجنتی یا mock) باید بلوک متغیرهای `:root` را دقیقاً تعریف کند
(`--sf-primary` … `--sf-font-heading` — از tokens پلن می‌آید) و کلاس‌های ساختاری
`sf-*` را پوشش دهد (`sf-container/nav/hero/section/grid/card/btn/footer` …).
فایده: صفحه fallback تعیّنی داخل CSS ایجنتی هم درست رندر می‌شود و پایه کتابخانه
reusable (P6) همین واژگان است.

## ۶. پرامپت‌ها و سیاست خطا (`ai-gateway/prompts.ts` + `index.ts`)

- `STATIC_DESIGN_SYSTEM`: خروجی `{css, js}` — بدون منبع خارجی، responsive در ۳۶۰/۷۶۸/۱۴۴۰، RTL-safe.
- `STATIC_PAGE_SYSTEM`: خروجی `{html}` — سند کامل، لینک داخلی با slug، تصویر فقط از
  لیست media داده‌شده یا gradient، ممنوعیت بازپیاده‌سازی ویجت‌ها (placeholder + تزریق P3).
- سیاست خطا مثل enrich صفحه‌به‌صفحه: خطای transport/خروجی نامعتبر هر بخش → fallback
  تعیّنی همان بخش + شمارش شفاف (`designFallback`, `fallbackPages` در resultJson)؛
  خطای کوتی همیشه propagate می‌کند. مسیر mock کاملاً deterministic است
  (`mock/generate-static-bundle.ts` — محتوا از spec sections، RTL برای fa).

## ۷. نسخه‌ها و برگشت

- `commitSpec` حالا `opts.bundle` می‌گیرد؛ تشخیص تغییر = spec **یا** bundle عوض شده.
- restore نسخه، bundle آن نسخه را هم برمی‌گرداند (snapshot per version). بازگشت به
  نسخهٔ pre-bundle = سرو دوباره از spec renderer (fallback رفت‌وبرگشتی کامل).

## ۸. تست‌ها

- واحد: `tests/unit/static-bundle.test.ts` (۱۰ تست — قرارداد/سانیتایزر/سرو/tokens/mock).
- e2e: `npm run smoke:static` → `scripts/e2e-static-engine.mjs` (۲۸ چک: پلن، بیلد، کیفیت bundle،
  preview، publish/سرو عمومی، rollback رفت‌وبرگشتی).
- یادداشت: چک «enrich stats» در `e2e-phase5.mjs` حالت engine-aware شد — بعد از پیوت،
  پلن mock پیش‌فرض engine=static دارد و مسیر enrich مال موتور legacy/react است.

## ۹. محدودیت‌های شناخته‌شده (مسیر فازهای بعد)

- ~~ویجت‌ها هنوز تزریق نمی‌شوند (P3)~~ — انجام شد (بخش ۱۰).
- VERIFY (Playwright + axe + ۳ عرض) هنوز دروازه نیست (P4).
- engine=react هنوز به pipeline legacy برمی‌گردد (P5) با لاگ شفاف.
- ویرایش چت روی spec اعمال می‌شود و bundle را stale می‌گذارد تا بیلد بعدی — EditPlan
  سطح کد در P7.

## ۱۰. ویجت‌های کنترل‌شده — تزریق در زمان سرو (P3)

- کتابخانه: `src/widgets/<name>/embed.ts` + `src/widgets/registry.ts` — چهار ویجت v1:
  `contact-form`، `newsletter-form`، `slider`، `faq-accordion`.
- ایجنت فقط placeholder می‌نویسد: `<div data-sf-widget="name" data-sf-widget-id="id"></div>`
  (فهرست اسلات‌ها در پرامپت STATIC_PAGE از روی registry تولید می‌شود؛ قوانین PLAN هم).
- تزریق در زمان سرو و قبل از extract (`bundle/widgets.ts` → `serve.ts#prepareBundlePage`):
  استایل‌ها به styles صفحه و اسکریپت‌ها به scripts قابل‌اجرا می‌روند. فقط اسلاتی رندر می‌شود که
  id آن در blueprint همان صفحه باشد؛ اسلات ناشناس خنثی می‌شود؛ ویجتِ اعلام‌شده بدون اسلات قبل از
  `</body>` اضافه می‌شود (فراموشی اسلات = حذف فرم نیست).
- یکپارچگی داشبورد: contact → `/api/public/contact` (FormSubmission + ایمیل به مالک)؛
  newsletter → `/api/public/newsletter` (مدل NewsletterSubscriber، unique siteId+email،
  honeypot + rate limit، پاسخ همیشه silent 204). props هرگز از ایجنت قابل‌اعتماد نیست —
  registry اعتبارسنجی/escape می‌کند (تصویر slider فقط `/api/media/<id>`).
- پیش‌نمایش: فرم‌ها disabled با یادداشت صادقانه («پس از انتشار فعال می‌شود») — fetch وجود ندارد.
- داشبورد: `/dashboard/sites/[id]/inbox` (پیام‌ها + مشترکان، علامت خوانده/حذف) + کارت ورودی در صفحه انتشار.
- تست: `tests/unit/widgets.test.ts` (۹ تست) + بخش D2 در `npm run smoke:static` (۱۲ چک — تزریق،
  endpointها، honeypot، inbox API، پیش‌نمایش غیرفعال).
