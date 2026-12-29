# ENGINE-PIVOT: از Schema-driven به Agent-driven هیبرید

> تصمیم تأییدشده مدیر (2026-12-25). این سند جایگزین بخشی از ARCHITECTURE.md می‌شود؛
> بعد از پیاده‌سازی فاز ۱ به‌روزرسانی ARCHITECTURE.md و SITESPEC.md الزامی است.

## ۰. خلاصه تصمیم‌های مدیر

| محور | تصمیم |
|---|---|
| قالب خروجی | **هیبرید**: نیاز تعیین می‌کند — سایت ساده → HTML+CSS+JS ایستا؛ کارکرد نیازمند برنامه اختصاصی → React+بیلد |
| JS سفارشی | آزاد کامل، پس از sanitize |
| قرارداد ویجت v1 | فرم تماس، اسلایدر، فرم خبرنامه، FAQ آکاردئون |
| دروازه انتشار | کامل: sanitize + اسکرین‌شات ۳۶۰/۷۶۸/۱۴۴۰ + a11y — شکست = ممنوعیت انتشار |
| پایه طراحی | توکن هر سایت: پالت برند از ورودی + جفت فونت منتخب؛ چیدمان آزاد |
| استخراج اسکیما | خودکار، مستقیم به showcase |
| بازاستفاده | قالب شروع + کتابخانه few-shot («هر دو») |
| کتابخانه کد | با هر سایت، کامپوننت‌های reusable به کتابخانه SiteForge اضافه می‌شوند و در سایت‌های بعدی استفاده می‌شوند |
| مهاجرت | بتا است؛ سایت‌های موجود مهم نیستند — برش تیز (hard cutover) |
| ترتیب اجرا | امنیت اول (انجام شد ✅) → این پیوت |

## ۱. مفهوم پایه: سایت = کد واقعی + قرارداد ویجت

امروز: `Site.specJson → رندرر ثابت (۱۴ section)`. بعد از پیوت:

```
 intake مشتری
      │
      ▼
 ┌─────────────────────────────────────────────────────┐
 │  PLAN  (ai-gateway)                                 │
 │  خروجی: SiteBlueprint {                             │
 │    engine: "static" | "react",        ← نیاز تعیین می‌کند │
 │    tokens: DesignTokens,              ← پالت/فونت/شعاع/… │
 │    pages: [{ path, title, seo }],                   │
 │    widgets: [{ widget: "contact-form", id, props }],│
 │    brief: راهنمای چیدمان/ساختار برای ایجنت ساختن     │
 │  }                                                  │
 └─────────────────────────────────────────────────────┘
      │  (تأیید کاربر — مثل الان)
      ▼
 ┌─────────────────────────────────────────────────────┐
 │  BUILD (ai-gateway، چند مرحله‌ای)                    │
 │  engine=static → ایجنت HTML/CSS/JS هر صفحه را می‌نویسد │
 │  engine=react  → ایجنت کامپوننت‌های React می‌نویسد؛    │
 │                  پلتفرم esbuild می‌کند               │
 │  ویجت‌ها از کتابخانه تزریق می‌شوند (نه تولید دوباره)   │
 │  خروجی: SiteBundle (فایل‌های build شده + bundle.js)   │
 └─────────────────────────────────────────────────────┘
      │
      ▼
 ┌─────────────────────────────────────────────────────┐
 │  VERIFY (دروازه انتشار — اجباری)                     │
 │  sanitize کد → رندر headless در ۳ عرض → a11y/خطاها   │
 │  شکست → گزارش به ایجنت برای اصلاح (حداکثر N دور)     │
 └─────────────────────────────────────────────────────┘
      │
      ▼
 انتشار: سرو استاتیک bundle از طریق site-bridge (زیرساخت فعلی)
```

**اصل حفظ‌شده از معماری فعلی:** نسخه append-only، برگشت‌پذیری، پیش‌نمایش قبل از انتشار،
جداسازی کاربران، دفتر AiCall و کوتیفوا — همه با SiteBundle به‌جای SiteSpec کار می‌کنند.

## ۲. SiteBlueprint (قرارداد جدید داده)

- جای `Site.specJson` → `Site.blueprintJson` + `Site.bundlePath`/`Site.bundleJson`.
- `SiteVersion.bundle Json` (یا path) — همان دفتر نسخه، محتوای جدید.
- **نسخه قرارداد: `blueprintVersion: 1`**.
- ChangePlan → **EditPlan** در سطح کد/محتوای واقعی: ایجنت با دیدن کد فعلی، diff فایل‌ها می‌دهد
  (فقط فایل‌های لازم — الزام §6 استاندارد)؛ اعمال اتمیک + نسخه جدید + برگشت‌پذیر.
- SiteSpec قدیمی **به‌عنوان قرارداد ویجت‌ها زنده می‌ماند** (§۳) و به مرور به `widgets/` منتقل می‌شود.

## ۳. قرارداد ویجت (منبع حقیقت یکتا)

هر ویجت = یک پوشه در `src/widgets/<name>/`:

```
src/widgets/contact-form/
  contract.ts     ← تایپ props + zod-free validator (منبع حقیقت)
  render.tsx      ← پیاده‌سازی React (برای engine=react)
  embed.html      ← اسنیپت HTML+JS استاندارد (برای engine=static)
  README.md       ← مستند قرارداد برای پرامپت و انسان
```

قواعد:
- ایجنت **ویجت را تولید نمی‌کند؛ فراخوانی می‌کند**: در blueprint فقط `widget/name + props` می‌گذارد.
- تزریق: build pipeline اسنیپت/کامپوننت را در نقطه slot تزریق می‌کند.
- یکپارچگی داشبورد: داده فرم‌ها با endpointهای استاندارد پلتفرم (`/api/public/contact` و …)
  ثبت می‌شوند → FormSubmission داشبورد؛ props ایجنت نمی‌تواند endpoint را عوض کند.
- فهرست ویجت‌های مجاز در پرامپت **از روی registry تولید می‌شود** (نه دستی) — رفع تکرار ۵-جایه فعلی.

v1: `contact-form`، `newsletter-form`، `slider`، `faq-accordion` (هر چهار تأیید مدیر).

## ۴. موتور هیبرید (انتخاب engine)

- **static (پیش‌فرض):** HTML+CSS+JS ایستا. بدون بیلد؛ سرو فوری؛ توکن کم.
- **react:** وقتی نیاز برنامه اختصاصی است (فیلتر/سبد/تعامل پیچیده). ایجنت TSX می‌نویسد؛
  پلتفرم با esbuild (وابستگی کوچک، ثبت در گزارش طبق §2 استاندارد) در sandbox می‌بندد.
- انتخاب‌گر: مرحله PLAN با شرح نیاز تصمیم می‌گیرد؛ کاربر در تأیید پلن می‌بیند.
- **کتابخانه reusable:** هر bundle ساخت، کامپوننت‌های عمومی‌اش (heroها، بخش‌های قیمت و …)
  بعد از VERIFY به `library/` پیشنهاد می‌شوند؛ admin در پنل می‌بیند؛ در PLAN/BUILD به‌عنوان
  few-shot/قالب شروع استفاده می‌شوند (ترکیب «هر دو» انتخاب مدیر).

## ۵. VERIFY — دروازه انتشار

1. **Sanitizer**: strip تگ‌های خطرناک در کد ایجنت (اینلاین event handlerها مجاز — JS آزاد؛
   but: هیچ fetch به دامنه خارجی غیر از allowlist، هیچ تزریق `<script src=` خارجی).
2. **رندر headless** (Playwright، devDep): اسکرین‌شات ۳۶۰/۷۶۸/۱۴۴۰ + بدون خطای console +
   بدون اسکرول افقی + چک a11y سریع (axe-core).
3. شکست → خروجی ساختارمند خطا به ایجنت برای دور اصلاح (حداکثر ۲ دور) → بعد FAILED شفاف.
4. خروجی VERIFY در `BuildJob.phasesJson` (مشاهده‌پذیری موجود حفظ می‌شود).
5. Playwright فقط برای job VERIFY استفاده می‌شود (CI هم همان).

## ۶. استخراج اسکیما (نقطه ۳ خواسته مدیر)

بعد از انتشار موفق: job `EXTRACT` — از bundle نهایی توکن‌ها/ساختار/بخش‌ها استخراج و به‌عنوان
Showcase record (kind="extracted") مستقیم در showcase ثبت می‌شود (بدون بازبینی، طبق تصمیم).
+ همان رکورد به کتابخانه few-shot می‌رود.

## ۷. فازهای پیاده‌سازی

| # | محتوا | قابل تست |
|---|---|---|
| **P1** ✅ 2026-12-25 | قرارداد Blueprint + مدل DB (blueprintJson، bundle) + PLAN جدید با engine/tokens + ویزارد سازگار | پلن واقعی با engine و توکن تولید می‌شود — انجام شد: blueprint.ts، ستون‌های Site.blueprintJson/Site.bundleJson/SiteVersion.blueprint، پلن‌صفحه با engine/brief/widgets، smoke کامل سبز |
| **P2** ✅ 2026-12-25 | موتور static: ایجنت HTML/CSS/JS می‌نویسد، sanitizer، SiteBundle، سرو/پیش‌نمایش از bundle | سایت static کامل ساخت/پیش‌نمایش/انتشار/برگشت — انجام شد: `src/modules/bundle/` (contract/sanitize/serve/view)، `static-runner.ts` با فازهای analyze→design→pages→sanitize→assemble، پرامپت‌های STATIC_DESIGN/STATIC_PAGE در ai-gateway، ستون `SiteVersion.bundle`، سرو bundle در preview و public (لینک‌های داخلی rewrite، RTL wrapper)، mock deterministic کامل، `npm run smoke:static` سبز (۲۸ چک) |
| **P3** ✅ 2026-12-25 | ویجت‌ها v1 (۴ ویجت + registry + تزریق + داشبورد) | فرم تماس → FormSubmission داشبورد — انجام شد: `src/widgets/` (registry + ۴ embed)، تزریق سرو-زمان `bundle/widgets.ts`، `/api/public/newsletter` + NewsletterSubscriber، inbox داشبورد (`/dashboard/sites/[id]/inbox`)، پرامپت PLAN/STATIC از registry، mock با اسلات، ۹ تست واحد + smoke:static با ۱۲ چک ویجت (ALL PASS) |
| **P4** ✅ 2026-12-25 | VERIFY (Playwright + axe + ۳ عرض) به‌عنوان دروازه انتشار | انتشار سایت بد رد می‌شود با گزارش اصلاح — انجام شد: `src/modules/verify/` (types/gate/runner/pipeline)، رندر headless ۳۶۰/۷۶۸/۱۴۴۰ با console/request/external/overflow/axe، گزارش ساختارمند روی `SiteVersion.verifyJson/verifyStatus`، ۲ دور اصلاح خودکار با گزارش به ایجنت، دروازه انتشار `PUBLISH_BLOCKED_VERIFY` در publish-service، e2e `npm run smoke:verify` (۲۴ چک: سایت خوب PASSED+انتشار، سایت بد ۲ دور تعمیر→FAILED+رد انتشار ۴۰۳)، مستند `docs/VERIFY.md` |
| **P5** ✅ 2026-12-25 | موتور react (esbuild sandbox) | سایت react می‌سازد و منتشر می‌شود — انجام شد: `src/modules/builder/react-compile.ts` (esbuild SSR → renderToStaticMarkup + باندل IIFE hydration به assets/\<slug\>.js)، `react-runner.ts` با فازهای analyze→design→pages→compile→sanitize→assemble→verify، پرامپت REACT_PAGE + `gatewayReactPage` + اعتبارسنجی TSX، mock تعاملی (فیلتر زنده)، fallback هر-صفحه‌ای خطای compile، انتخاب engine در PLAN (هیوریستیک app-like → react)، همان SiteBundle → سرو/تزریق ویجت/rollback بدون تغییر، e2e `npm run smoke:react` (۲۱ چک: هیدریشن واقعی ۶→۲ آیتم، تزریق ویجت عمومی، rollback) |
| **P6** | EXTRACT → showcase خودکار + کتابخانه reusable + few-shot | سایت جدید از روی قالب با توکن کمتر |
| **P7** | EditPlan در سطح کد (chat edit scoped) + به‌روزرسانی ARCHITECTURE.md/SITESPEC.md | ویرایش فقط فایل‌های لازم را عوض می‌کند |

P2 قبل از P3 می‌آید چون ویجت‌ها در دو موتور تزریق می‌شوند ولی سرو bundle زیربنای هر دوست.
هر فاز: تست e2e جدید + چک‌لیست فارسی + push به GitHub (CI سبز).

## ۸. ریسک‌ها و تخفیف

- **هزینه توکن کدجن** → کتابخانه reusable + قالب شروع + budget توکن هر مرحله (مکانیزم فعلی حفظ).
- **کیفیت نوسانی خروجی آزاد** → VERIFY دروازه اجباری + دور اصلاح محدود.
- **امنیت JS آزاد** → sanitizer + CSP سخت روی صفحات منتشرشده + no خارجی script.
- **bloat کتابخانه** → dedupe با contentHash (الگوی MediaAsset) + بازبینی admin برای ارتقای کتابخانه.
- **بیلد react روی Plesk** → esbuild بومی (بدون webpack) و اجرا در worker موجود.
