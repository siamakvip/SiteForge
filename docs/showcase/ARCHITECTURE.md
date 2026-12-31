# معماری Showcase Factory (ARCHITECTURE)

## ۱. چرا یک اپ واحد با Static Export؟

۲۰ سایت مستقل در قالب **یک اپلیکیشن Next.js واحد** (`showcases/`) با خروجی **Static Export** (`output: 'export'`) ساخته می‌شوند:

- «۲۰ اپ سنگین» نداریم؛ یک بیلد، یک خروجی استاتیک قابل هاست روی هر فضایی (Plesk، CDN، site-deploy).
- هر سایت **Multiple Root Layout** مخصوص خودش را دارد (route group مجزا) ⇒ `dir/lang`، فونت و CSS مستقل بدون تداخل.
- ناوبری بین سایت‌ها full page load است — دقیقاً همان جداسازی که می‌خواهیم.
- تعامل‌ها کلاینت‌ساید و بدون بک‌اند واقعی‌اند (Demo Flow کنترل‌شده با localStorage).

## ۲. ساختار پوشه‌ها

```
showcases/
  package.json            → next/react (هم‌نسخهٔ SiteForge)، وابستگی runtime دیگر فقط lucide-react
  next.config.mjs         → output:'export'، images.unoptimized، eslint.ignoreDuringBuilds
  src/
    app/
      (index)/layout.tsx + page.tsx      → کاتالوگ عمومی همهٔ Showcaseها در "/"
      (<id>)/layout.tsx                  → root layout هر سایت (html dir/lang + fonts + wrapper)
      (<id>)/<id>/…/page.tsx             → صفحات سایت
    sites/<id>/
      theme.css           → کل CSS سایت، همیشه scope‌شده زیر `.s-<alias>`
      content.ts          → کل متن‌ها و داده‌ها (محتوا جدا از کد)
      components.tsx      → nav/footer/بخش‌های اختصاصی همان سایت (client island)
    lib/
      ui.tsx              → کیت مشترک (client): Reveal, Tabs, Accordion, Lightbox, Modal, Marquee, Field, isEmail, DemoFooter, useLocalStorage, FaNum, cn
      demo.ts             → useDemoList, makeCode, useCountdown, nightsBetween, toman, faNum
      fa.ts               → toFa برای server components (خارج از client boundary)
      registry.ts         → رجیستری ۲۰ سایت (routes/hero/shots) — منبع یگانهٔ QA و اسکرین‌شات و کاتالوگ
      seo.ts              → pageMeta helper
    fonts/LICENSES.md     → همهٔ فونت‌ها OFL
  public/
    fonts/*.woff2 + fonts.css (src/styles/fonts.css)
    img/<id>/             → تصاویر اختصاصی هر سایت (WebP بهینه)
    shots/<id>/           → اسکرین‌شات واقعی مرورگر (desktop/mobile)
  scripts/
    fetch-fonts.mjs       → دانلود فونت‌های OFL از Google Fonts + تولید fonts.css
    gen-images.mjs        → تولید تصاویر با z-ai CLI از manifest (scripts/images/<id>.json)
    optimize.py           → تبدیل PNG→WebP بهینه (hero 1600 / card 900 / shots 1440)
    serve.mjs             → سرور استاتیک برای out/
    qa.mjs                → تست مرورگری سه عرض: console/http/broken-img/overflow
    shoot.mjs             → اسکرین‌شات واقعی Playwright (با اسکرول برای Reveal)
```

### قواعد جداسازی (الزامی)

1. **CSS هر سایت فقط زیر `.s-<alias>`** (مثلاً `.s-noor`). هیچ سلکتور global جز reset مشترک.
2. کامپوننت مشترک جدید فقط وقتی به کیت اضافه می‌شود که ≥۳ سایت لازمش داشته باشند؛ وگرنه داخل `src/sites/<id>/components.tsx`.
3. توسعه‌دهندهٔ یک سایت فقط در `src/app/(<id>)/`، `src/sites/<id>/` و `public/img/<id>/` می‌نویسد.
4. محتوا فقط در `content.ts`.
5. **server components باید `toFa` را از `@/lib/fa` بگیرند، نه از `ui.tsx`** (client boundary).

## ۳. افزودن سایت جدید (روند کوتاه)

1. بریف در `docs/showcase/briefs/<id>.md` (قالب: PLAYBOOK §۲) + ردیف در registry و کاتالوگ.
2. Route group + صفحات؛ theme.css با scope؛ content.ts کامل.
3. تصاویر در `public/img/<id>/` (manifest + gen-images + optimize).
4. `npm run build` سبز؛ `qa.mjs` صفر خطا؛ shoot + optimize.
5. صفحهٔ معرفی در SiteForge: `content/showcase/<id>.json` + ردیف seed.
6. Commit + **Push بلافاصله** (درس L7).
7. LEARNINGS در صورت تجربهٔ جدید.

## ۴. رابطه با SiteForge اصلی

- **دادهٔ صفحهٔ معرفی:** `content/showcase/<id>.json` (نام، صنعت، تگ‌لاین، داستان، designDirection، features، pages، tech، shots، demoUrl، accent).
- **گرید عمومی `/showcase`:** مدل DB موجود (`Showcase`) با seed idempotent بر اساس slug؛ کارت وقتی JSON معرفی موجود باشد به `/showcase/[slug]` لینک می‌شود (کاور = اسکرین‌شات واقعی).
- **صفحهٔ معرفی `/showcase/[slug]`:** کاور، توضیح، Design Direction، ویژگی‌ها، صفحات، تکنولوژی، گالری shots، دکمهٔ دمو، iframe preview (با fallback)، CTA.
- **seed:** ردیف‌های `Showcase` با `kind:"template"` + `bizType` + `templatePages`.
- **i18n:** کلیدهای `show.*` در fa.ts و en.ts.

## ۵. انتشار دمو

- خروجی `showcases/out/` استاتیک است؛ سه مسیر: (۱) لینک عمومی پایدار با site-deploy، (۲) self-host روی Plesk (کپی out/ در docroot ساب‌دامین)، (۳) iframe در صفحهٔ معرفی SiteForge در صورت مجوز هدرها.
- `demoUrl` در JSON هر سایت ثبت می‌شود.

## ۶. SEO و عملکرد

- metadata کامل هر صفحه + HTML سمانتیک + sitemap استاتیک.
- بودجه: CSS ≤ ~35KB gzip، JS غیرتعاملی ≤ ~120KB، Hero ≤ 250KB.

## ۷. تست

- `node scripts/qa.mjs --site <id>` — سه عرض 1440/768/390.
- `npm run slop-lint` (اسکریپت سمت SF با tsx) — بدون floor.
- تست‌های SiteForge اصلی (`npm test`) بعد از هر تغییر اپ اصلی.
