# VERIFY — دروازه انتشار (ENGINE-PIVOT P4)

> تصمیم تأییدشده مدیر (ENGINE-PIVOT §۵): sanitize کد → رندر headless در ۳ عرض →
> a11y/خطاها — شکست = ممنوعیت انتشار.

## جریان

```
BUILD (static یا react)
   │  sanitize + assemble + commit نسخه (دفتر append-only)
   ▼
VERIFY (فاز پایانی build، داخل خود job)
   │  هر صفحه × ۳۶۰/۷۶۸/۱۴۴۰ با Playwright (chromium headless)
   │    - console.error / استثنای شکارنشده   → critical
   │    - درخواست same-origin شکسته / ≥۴۰۰   → critical
   │    - هر درخواست به origin خارجی        → critical (روی route level بلاک می‌شود)
   │    - اسکرول افقی                        → critical (استاندارد §۵)
   │    - axe-core: impact ≥ serious         → بلاک‌کننده (moderate/minor فقط ثبت)
   ▼
شکست؟ → گزارش ساختارمند به ایجنت برای اصلاح (حداکثر ۲ دور) → هنوز شکست؟
   │     Build = FAILED شفاف؛ نسخه با verifyStatus=FAILED در دفتر می‌ماند
   ▼
PUBLISH: نسخه‌ای که verifyStatus=FAILED دارد هرگز منتشر نمی‌شود
   (PUBLISH_BLOCKED_VERIFY — 403، در publish-service)
```

## نتیجه کجا ذخیره می‌شود؟

- `SiteVersion.verifyJson` — گزارش کامل (صفحه × عرض، پیام‌ها، مسیر اسکرین‌شات‌ها).
- `SiteVersion.verifyStatus` — `PASSED | FAILED | SKIPPED`.
- اسکرین‌شات‌ها: `storage/verify/<jobId>/<slug>-<width>.png` (gitignored).
- لاگ build و `BuildJob.resultJson.verify` — خلاصه + تعداد دور اصلاح.

## تخفیف‌ها و سیاست‌ها (چرا)

| سیاست | دلیل |
|---|---|
| فونت‌های پلتفرم (fonts.googleapis/gstatic، cdn.jsdelivr) در allowlist خارجی‌ها | chrome پلتفرم است نه محتوای ایجنت؛ کد ایجنت همچنان از sanitizer رد می‌شود |
| `color-contrast` فقط ثبت (نه بلاک) | axe پس‌زمینه gradient را نمی‌تواند بسنجد — false-positive سیستماتیک؛ در گزارش برای بازبینی انسانی می‌ماند |
| `_rsc=` و `/login` benign | پیش‌بارگذاری RSC و ریدایرکت لاگینِ chrome پلتفرم روی preview |
| `Failed to load resource` در console نادیده | لاگ شبکه‌ای مرورگر است؛ معادل URL-دارش از handlerهای request می‌آید (بدون double-count) |
| همه درخواست‌های خارجی روی route level abort | اجرای واقعی «هیچ fetch به دامنه خارجی» + جلوگیری از hang رندر |

## متغیرهای محیطی

| متغیر | پیش‌فرض | معنا |
|---|---|---|
| `VERIFY_DISABLED` | نامقدار | `1` → دروازه SKIPPED (انتشار آزاد، ثبت شفاف) |
| `VERIFY_BASE_URL` | `http://127.0.0.1:3000` | مبنای URLهای preview برای رندر |
| `VERIFY_A11Y_FAIL_ON` | `serious` | کمینه impact بلاک‌کننده: `critical/serious/moderate/minor/off` |
| `VERIFY_A11Y_IGNORE` | `color-contrast` | قواعد axe فقط-ثبت (comma-separated) |
| `VERIFY_EXTERNAL_ALLOWLIST` | ۳ دامنه فونت | دامنه‌های خارجی مجاز اضافه |

## Plesk / سرور production

Playwright به‌عنوان devDependency نصب می‌شود ولی **باینری مرورگر** با
`npx playwright install chromium` دانلود می‌شود. روی سروری که مرورگر ندارد،
دروازه خودش را `SKIPPED` ثبت می‌کند (نه FAILURE) و انتشار آزاد می‌ماند —
شفاف، با دلیل، روی همان نسخه. برای فعال‌کردن دروازه روی سرور: یک بار
`npx playwright install chromium` (به‌عنوان کاربر burya) و سپس deploy.

## CI

`smoke:verify` و `smoke:react` محلی/پایپ‌لاین اجرا می‌شوند؛ افزودن آن‌ها به
CI گیت‌هاب نیازمند `npx playwright install --with-deps chromium` روی runner است
(اقدام بعدی — CI فعلی بدون Playwright سبز می‌ماند).
