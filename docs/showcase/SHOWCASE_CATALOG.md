# SHOWCASE_CATALOG — فهرست ساختاریافتهٔ همهٔ Showcaseها

> قبل از ساخت سایت جدید این جدول را بخوان تا صنعت، سبک، پالت و ترکیب‌بندی تکراری نسازی.
> ستون وضعیت: `planned / building / qa / complete`. QA = Playwright سه عرض (1440/768/390): console error، broken asset، overflow — همگی صفر.

## 🌐 دموی عمومی

**URL پایه:** https://siteforge-showcase-vt9o.zai-ai.site
کاتالوگ عمومی همهٔ سایت‌ها در `/` و هر سایت در `/{id}/`. صفحه‌های معرفی در خود SiteForge: `/showcase/[id]` (با iframe پیش‌نمایش زنده — هدرهای X-Frame/CSP هاست اجازهٔ embed می‌دهد).
Self-host آلترناتیو: کپی `showcases/out/` در docroot هر هاست استاتیک (مثلاً ساب‌دامین Plesk).

**زبان‌ها:** ۱۸ سایت فارسی (RTL) + ۲ سایت انگلیسی (LTR: lissan-ai، nazari). **قانون (از 0.19.1): هر دمو در بخش showcase باید در همهٔ زبان‌های فعال SiteForge کامل باشد** — JSON هر سایت بلاک `translations` کامل برای زبان دیگر دارد؛ کارت گرید، فیلترها و صفحهٔ معرفی در `/fa/showcase` کاملاً فارسی و در `/en/showcase` کاملاً انگلیسی‌اند. قفل خودکار: تست `showcase-bilingual.test.ts` + چک‌های e2e-smoke. دموی قدیمی «Coming soon» (بدون تصویر/تک‌زبانه) ممنوع است — ردیف‌های pre-Factory در seed حذف و از دیتابیس‌های موجود پاک می‌شوند. (ترجمهٔ *محتوای داخل خود سایت‌های دمو* — مثلاً نسخهٔ انگلیسی کاملِ یک سایت فارسی — همچنان نقشهٔ راه نسل بعد است و به این قانون مربوط نمی‌شود.)

## ماتریس ضدتکرار (پالت‌محور)

accentهای اشغال‌شده: آجری تیره، برنجی، مسی جنگلی، گوجه‌ای، خونی، شامپاینی، قرمز مسابقه، مرجانی، لیمویی، طلایی مات، پرسیمون، سبز moss، شنگرف، سبز صنوبر، خردلی، برنز قهوه‌ای، کهربایی ایمنی، لاجورد مات، قرمز صحنه، خاکستری گرم. Layoutهای اشغال‌شده: editorial نامتقارن، داشبورد داده، lodge گرم، منومحور، lookbook، گالری مخمل، spec-sheet، کلینیک آرام، grid انرژیک، serif مالی، product-led، terminal، پوستر برتال، ایندکس سوئیسی، سیلابس آکادمیک، نهادی رسمی، صنعتی ایزومتریک، حقوقی سنگین، پوستر کنفرانس، masonry عکس.

## فهرست ۲۰ سایت نسلهٔ اول — همهٔ COMPLETE

| # | id | برند | صنعت | lang | Layout امضا | صفحات | دمو | وضعیت |
|---|----|------|------|------|-------------|--------|-----|--------|
| 1 | noor-atelier | استودیو معماری نُه | معماری و داخلی | fa-rtl | editorial نامتقارن + ایندکس شماره‌دار | 7 | /noor-atelier/ | complete · QA صفر خطا |
| 2 | haft-aseman | املاک هفت‌آسمان | املاک | fa-rtl | داشبورد فهرست‌محور + محاسبه‌گر اقساط | 8 | /haft-aseman/ | complete · QA صفر خطا |
| 3 | kajestan | اقامتگاه کاج‌ستان | هتل لوکس | fa-rtl | lodge گرم + رزرو کامل با نرخ فصلی | 8 | /kajestan/ | complete · QA صفر خطا |
| 4 | mehr-namak | مِهر و نمک | رستوران | fa-rtl | منومحور + جست‌وجو + اسلات‌ها | 8 | /mehr-namak/ | complete · QA صفر خطا |
| 5 | avijeh | آویژه | مد و پوشاک | fa-rtl | lookbook + سبد/checkout کامل | 8 | /avijeh/ | complete · QA صفر خطا |
| 6 | zarrineh | زرینه | جواهرات | fa-rtl | گالری مخمل تیره + شناسنامهٔ ماتری | 8 | /zarrineh/ | complete · QA صفر خطا |
| 7 | arian-motors | آریان موتورز | خودرو | fa-rtl | spec-sheet + مقایسه + ارزیابی تروید | 8 | /arian-motors/ | complete · QA صفر خطا |
| 8 | tandarost | تندرست | کلینیک | fa-rtl | کلینیک آرام + نوبت‌دهی ۳ قدمی | 9 | /tandarost/ | complete · QA صفر خطا |
| 9 | harakaat | استودیو حرکت | فیتنس | fa-rtl | grid انرژیک تیره + ظرفیت اسلات | 8 | /harakaat/ | complete · QA صفر خطا |
| 10 | sarmaye-negar | سرمایه‌نگار | مالی | fa-rtl | serif مالی + ماشین‌حساب SVG | 9 | /sarmaye-negar/ | complete · QA صفر خطا |
| 11 | taskban | تسک‌بان | SaaS | fa-rtl | product-led + ماک CSS بدون تصویر | 8 | /taskban/ | complete · QA صفر خطا |
| 12 | lissan-ai | Lissan AI | محصول AI | en-ltr | terminal + playground کنسولی | 7 | /lissan-ai/ | complete · QA صفر خطا |
| 13 | par-agency | آژانس پَر | آژانس خلاقیت | fa-rtl | پوستر برتال + hover-preview | 8 | /par-agency/ | complete · QA صفر خطا |
| 14 | rokh-studio | استودیو رُخ | برندینگ | fa-rtl | ایندکس سوئیسی + cursor-follow | 7 | /rokh-studio/ | complete · QA صفر خطا |
| 15 | ravand-academy | آکادمی رَوَند | آموزش آنلاین | fa-rtl | سیلابس آکادمیک + آکاردئون ۸ هفته | 8 | /ravand-academy/ | complete · QA صفر خطا |
| 16 | afaq-university | دانشگاه آفاق | دانشگاه | fa-rtl | نهادی رسمی + چک‌لیست پذیرش | 9 | /afaq-university/ | complete · QA صفر خطا |
| 17 | sabalan-industry | صنعت‌گستر سبلان | صنعتی | fa-rtl | صنعتی ایزومتریک + SVG hotspot | 8 | /sabalan-industry/ | complete · QA صفر خطا |
| 18 | raahedad | راهِ داد | حقوقی | fa-rtl | حقوقی سنگین + جدول وکلا | 8 | /raahedad/ | complete · QA صفر خطا |
| 19 | reshteh-conf | کنفرانس رَشته | رویداد | fa-rtl | پوستر کنفرانس + شمارش معکوس | 8 | /reshteh-conf/ | complete · QA صفر خطا |
| 20 | nazari | Nazari | عکاس/هنرمند | en-ltr | masonry مونوکروم + lightbox | 7 | /nazari/ | complete · QA صفر خطا |

**جمع: ۱۵۹ صفحه، ~۱۲۰ تعامل واقعی نمایشی، ۹۳ تصویر اختصاصی AI، ۹ فونت OFL، صفر خطای مرورگر در ۴۷۷ بارگذاری صفحه (159×3 عرض).**

## تکنولوژی‌های کلیدی (برای معرفی)

- Next.js 15 App Router، Static Export، Multiple Root Layout per site (route group)، CSS scope `.s-<id>`، فونت‌های محلی woff2، کیت UI مشترک (Tabs/Accordion/Lightbox/Modal/Reveal/Marquee)، Demo Flow با localStorage، ارقام فارسی، RTL کامل.

## سابقهٔ نسخه‌های بعدی (برای تولید هفتگی — جلوگیری از تکرار)

- نسل ۱: بالا (۲۰ سایت، دسامبر ۲۰۲۶). صنعت‌های اشغال‌شده: معماری، املاک، هتل، رستوران، پوشاک، جواهرات، خودرو، کلینیک، فیتنس، مالی، SaaS، AI product، آژانس، برندینگ، آموزش آنلاین، دانشگاه، صنعتی، حقوقی، کنفرانس، عکاس.
- پیشنهاد نسل ۲: فروشگاه لوازم خانگی، آژانس مسافرت، کافی‌شاپ تخصصی قهوه، پرتفولیوی طراح UX، استارتاپ فودتک، بیمه، پت‌شاپ، مدرسهٔ موسیقی، شرکت لجستیک، محصول RTL دیگر…
