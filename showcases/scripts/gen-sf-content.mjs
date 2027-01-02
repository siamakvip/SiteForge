// Generates content/showcase/<id>.json for all 20 showcase sites (registry-driven).
// Usage: node scripts/gen-sf-content.mjs   (run from showcases/)
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from "node:fs";
import path from "node:path";

const SF = path.resolve("..");
const OUT = path.join(SF, "content", "showcase");
mkdirSync(OUT, { recursive: true });

const regSrc = readFileSync("src/lib/registry.ts", "utf8");
const SITES = [...regSrc.matchAll(/id:\s*"([^"]+)"[\s\S]*?brand:\s*"([^"]+)"[\s\S]*?industry:\s*"([^"]+)"[\s\S]*?lang:\s*"([^"]+)"[\s\S]*?accent:\s*"([^"]+)"[\s\S]*?pages:\s*\[([^\]]+)\][\s\S]*?hero:\s*"([^"]+)"[\s\S]*?shots:\s*\[([^\]]+)\]/g)].map((m) => {
  const arr = (s) => [...s.matchAll(/"([^"]+)"/g)].map((x) => x[1]);
  return { id: m[1], brand: m[2], industry: m[3], lang: m[4], accent: m[5], pages: arr(m[6]), hero: m[7], shots: arr(m[8]) };
});

const META = {
  "noor-atelier": {
    tagline: "بازسازی خانه‌های قدیمی، با حوصله",
    story: "آتلیه‌ای پنج‌نفره در دروازهٔ دولت که بازسازی خانه‌های قدیمی و فضاهای کوچک را با ماکت مقوایی و جلسه‌های قهوه شروع می‌کند. سایت حول «ایندکس پروژه‌ها» ساخته شده است.",
    design: "ادیتوریال نامتقارن با تیترهای بزرگ Markazi، خطوط مویی تمام‌عرض و شماره‌های درشت فارسی؛ پالت گچی/ذغالی با accent آجری؛ حرکت فقط در Revealهای ظریف.",
    features: ["ایندکس پروژه‌ها با فیلتر دسته", "روایت کامل دو پروژه با جدول مشخصات", "گالری Lightbox با کیبورد", "فرم پروژه با کد پیگیری", "فرایند ۵ مرحله‌ای", "Responsive کامل RTL"],
    tech: ["Next.js 15", "Static Export", "RTL", "Zero runtime deps"],
    bizType: "other",
    templatePages: "home,projects,projects-detail,process,studio,contact",
  },
  "haft-aseman": {
    tagline: "قیمت را روی میز می‌گذاریم",
    story: "گروه املاک خانوادگی با ۱۴ سال سابقه در شمال تهران؛ سایت داده‌محور با فهرست زندهٔ املاک، شاخص بازار و محاسبه‌گر اقساط.",
    design: "داشبورد داده‌محور: نوار فیلتر چسبان، کارت‌های ملک با چیپ‌های مشخصات، اعداد برنجی روی سرمه‌ای دودی؛ جدول‌ها و ارقام فارسی همه‌جا.",
    features: ["فهرست املاک با فیلتر منطقه/قیمت/اتاق + مرتب‌سازی", "علاقه‌مندی با persist و بج در nav", "محاسبه‌گر اقساط با چارت SVG دست‌ساز", "فرم بازدید با کد پیگیری", "صفحهٔ راهنمای خرید", "دو دفتر با ساعت کاری"],
    tech: ["Next.js 15", "Static Export", "SVG Charts", "localStorage Demo"],
    bizType: "other",
    templatePages: "home,listings,listing-detail,services,guide,about,contact",
  },
  kajestan: {
    tagline: "۱۲ اتاق در دل جنگل کاج",
    story: "اقامتگاه بوتیک جنگلی با رزرو واقعی نمایشی؛ سایت با عکس‌های بزرگ آرام و فرایند رزرو کامل (نرخ فصلی، کد رزرو، «رزروهای من»).",
    design: "Lodge گرم: Hero تمام‌صفحه با کارت overlap، کارت‌های افقی اتاق، پالت کرم/جنگلی با accent مسی؛ تایپ Markazi آرام.",
    features: ["رزرو کامل با محاسبهٔ شب و نرخ فصلی", "«رزروهای من» با لغو", "تب‌های رفاهیات", "گالری دسته‌بندی‌شده با Lightbox", "صفحهٔ اتاق با رزرو مستقیم", "مسیر دسترسی از تهران/ساری"],
    tech: ["Next.js 15", "Static Export", "Intl fa-IR calendar", "localStorage Demo"],
    bizType: "hotel",
    templatePages: "home,rooms,room-detail,amenities,gallery,reserve,contact",
  },
  "mehr-namak": {
    tagline: "۱۸ غذا از دفترچهٔ مادربزرگ",
    story: "رستوران سنتی-مدرن با منوی کوتاه؛ سایت منومحور با جست‌وجوی زنده، رزرو میز با اسلات‌های واقع‌نما و بج «الان باز است» برای شعب.",
    design: "منومحور با خط‌چین‌های قدیمی میان نام و قیمت، تیترهای Lalezar درشت و پالت آردی/گوجه‌ای؛ «غذای شنبه» با نوار رنگی.",
    features: ["منوی ۴ دسته با جست‌وجوی زنده", "جزئیات غذای امضا", "رزرو میز با اسلات پر/خالی", "«رزروهای من»", "تب شعب با بج باز/بستهٔ زنده", "داستان سه‌نسلی"],
    tech: ["Next.js 15", "Static Export", "Dotted-leader menu", "localStorage Demo"],
    bizType: "restaurant",
    templatePages: "home,menu,dish-detail,reserve,branches,story,contact",
  },
  avijeh: {
    tagline: "دوازده طرح در هر فصل",
    story: "برند پوشاک با تولید محدود و شفافیت قیمت؛ سایت با سبد خرید کامل نمایشی، کد تخفیف و checkout سه‌مرحله‌ای با کد سفارش.",
    design: "Lookbook ادیتوریال: کمپین تمام‌عرض، تایپ درشت Estedad، گرید نامتقارن محصولات و سبد Drawer؛ accent خونی روی استخوانی.",
    features: ["سبد خرید کامل با سایز/رنگ اجباری", "Drawer سبد + صفحهٔ سبد", "کد تخفیف AVIJEH10", "Checkout ۳ مرحله‌ای با کد سفارش", "فیلتر دسته/رنگ/قیمت", "تفکیک هزینهٔ پارچه/دوخت"],
    tech: ["Next.js 15", "Static Export", "Cart Context", "localStorage Demo"],
    bizType: "other",
    templatePages: "home,shop,product-detail,cart,checkout,brand,contact",
  },
  zarrineh: {
    tagline: "کارگاه جواهرات سه‌نسلی",
    story: "جواهرفروشی بازار طلا با شناسنامهٔ ماتری برای هر قطعه؛ سایت تیرهٔ مخملی با کالکشن‌ها، فیلتر و فرم سفارش طراحی.",
    design: "گالری مخمل مشکی با جداکننده‌های طلایی مویی، ماکروی Hero، hover-zoom ظریف روی کارت‌ها و جدول‌های شناسنامهٔ فنی.",
    features: ["فیلتر کالکشن با شمارنده", "شناسنامهٔ ماتری (وزن/عیار/نگین)", "hover-zoom تصویر", "فرم استعلام با کد", "سفارش طراحی CAD با «درخواست‌های من»", "تم تیره با کنتراست AA"],
    tech: ["Next.js 15", "Static Export", "Dark theme", "localStorage Demo"],
    bizType: "other",
    templatePages: "home,collections,collection-detail,product-detail,atelier,services,contact",
  },
  "arian-motors": {
    tagline: "با گزارش ۱۸۰ چک‌پوینت",
    story: "گالری خودرو با برگهٔ تست برای هر خودرو؛ سایت spec-sheet با جدول فنی کامل، مقایسهٔ دو خودرو و ارزیابی تروید قانون‌مند.",
    design: "spec-sheet تیرهٔ گرافیت: کارت‌های ردیفی موجودی، اعداد mono فنی، نقطه‌های وضعیت چک‌پوینت و accent قرمز مسابقه‌ای خیلی محدود.",
    features: ["فیلتر چندبعدی موجودی + مرتب‌سازی", "مقایسهٔ ۸ فیلدی دو خودرو", "ارزیابی تروید deterministic", "رزرو تست‌درایو با کد", "گزارش ۱۲ چک‌پوینت", "SVG خطی نمای خودرو"],
    tech: ["Next.js 15", "Static Export", "Mono numerals", "localStorage Demo"],
    bizType: "other",
    templatePages: "home,inventory,car-detail,services,trade,about,contact",
  },
  tandarost: {
    tagline: "نوبت بدون صف، هزینهٔ شفاف",
    story: "کلینیک چندتخصصی با نوبت‌دهی سه‌قدمی واقعی نمایشی؛ سایت آرام با تعرفهٔ شفاف، پزشکان فیلترشدنی و FAQ جست‌وجودار.",
    design: "کلینیک آرام: فقط Vazirmatn با سلسله‌مراتب وزنی، پالت teal عمیق/سفید با accent مرجانی، کارت نوبت در Hero.",
    features: ["نوبت‌دهی ۳ قدمی با اسلات‌های پر", "«نوبت‌های من» با لغو", "FAQ با جست‌وجو", "فیلتر پزشکان", "جدول تعرفه و بیمه‌های قراردادی", "تب تخصص‌ها"],
    tech: ["Next.js 15", "Static Export", "Intl fa-IR dates", "localStorage Demo"],
    bizType: "clinic",
    templatePages: "home,services,service-detail,doctors,appointment,faq,about,contact",
  },
  harakaat: {
    tagline: "۴۵ دقیقه، بدون حاشیه",
    story: "استودیوی فیتنس با برنامهٔ هفتگی زنده؛ سایت تیرهٔ انرژیک با رزرو اسلات و ظرفیت واقعی نمایشی.",
    design: "Grid انرژیک تیره: تیتر بزرگ با یک کلمهٔ لیمویی، جدول برنامه با ساعت‌های mono، کارت‌های افقی کلاس با نقطه‌های سطح.",
    features: ["برنامهٔ هفتگی با تب روزها", "رزرو اسلات با ظرفیت کم‌شونده", "«تکمیل» برای اسلات پر", "مقایسهٔ ۳ پلن", "ساختار دقیقه‌به‌دقیقهٔ کلاس", "فرم جلسهٔ آزمایشی"],
    tech: ["Next.js 15", "Static Export", "Dark theme", "localStorage Demo"],
    bizType: "other",
    templatePages: "home,classes,class-detail,coaches,schedule,plans,contact",
  },
  "sarmaye-negar": {
    tagline: "مشاور دستمزدی، بدون فروش محصول",
    story: "مشاور سرمایه‌گذاری مستقل با گزارش «عدد و تفسیر»؛ سایت serif سنگین با ماشین‌حساب آرام و چارت‌های SVG دست‌ساز و دیسکلیمر صادقانه.",
    design: "serif مالی: Markazi + اعداد mono، چارت خطی SVG آرام در Hero، ایندکس شماره‌دار گزارش‌ها، پالت کاغذی/سبز جنگلی با طلایی مات.",
    features: ["ماشین‌حساب ترکیبی با جدول سال‌به‌سال", "چارت SVG زنده", "«چه می‌کنیم/چه نمی‌کنیم»", "ایندکس گزارش‌ها با فیلتر", "دیسکلیمر ریسک همه‌جا", "کد اخلاق"],
    tech: ["Next.js 15", "Static Export", "Hand-drawn SVG charts", "Compounding engine"],
    bizType: "other",
    templatePages: "home,services,insights,article,calculator,team,about,contact",
  },
  taskban: {
    tagline: "مدیریت کار تیمی به فارسی",
    story: "SaaS مدیریت کار با قیمت تومان و راه‌اندازی ۴ دقیقه‌ای؛ سایت محصول‌محور با ماک UI کاملاً CSS، toggle قیمت و ثبت‌نام سه‌قدمی.",
    design: "product-led: ماک رابط کاربری ساخته‌شده با CSS خالص (لیست/کانبان/گزارش)، پالت شنی/پرسیمون و toggle ماهانه/سالانه.",
    features: ["ماک UI تب‌دار در Hero", "Toggle قیمت با محاسبهٔ صرفه‌جویی", "جدول مقایسهٔ ۱۰ فیلد", "ثبت‌نام ۳ قدمی با پیش‌نمایش workspace", "FAQ آکاردئون", "بدون تصویر — همه CSS"],
    tech: ["Next.js 15", "Static Export", "CSS product mock", "localStorage Demo"],
    bizType: "other",
    templatePages: "home,features,pricing,docs,signup,customers,blog,contact",
  },
  "lissan-ai": {
    tagline: "Grounded answers over your own documents",
    story: "Product playground AI (English site): canned-response playground with streaming text and citation chips, honest about demo mode and model limits.",
    design: "Terminal-meets-editorial: dark charcoal with paper text, moss-green accent under 3% of viewport, mono labels, pointer-reactive SVG line field in the hero only.",
    features: ["Interactive canned playground", "Word-by-word streaming", "Citation chips with highlight", "Code blocks with copy state", "Annual/monthly pricing", "Pointer field (touch/reduced-motion aware)"],
    tech: ["Next.js 15", "Static Export", "English/LTR", "Zero deps"],
    bizType: "other",
    templatePages: "home,product,docs,pricing,playground,about,contact",
  },
  "par-agency": {
    tagline: "کمپین‌های دو هفته‌ای، یک ایده",
    story: "آژانس خلاقیت با کارهای پوستری؛ سایت برتال با hover-preview کنار نشانگر، marquee آرام و فرم برویف واقعی.",
    design: "پوستر برتال: تیترهای عظیم Lalezar با یک کلمهٔ شنگرف، ردیف‌های ایندکسی کارها و پالت کرم/مشکی.",
    features: ["hover-preview کارها (pointer-follow)", "marquee پروژه‌ها", "فیلتر حوزه‌ها", "Case Study با اعداد معقول", "فرم برویف ۷ فیلدی", "«برویف‌های من»"],
    tech: ["Next.js 15", "Static Export", "Pointer-follow preview", "localStorage Demo"],
    bizType: "other",
    templatePages: "home,services,work,case-study,studio,brief,contact",
  },
  "rokh-studio": {
    tagline: "ایندکس‌محور، بدون شعار",
    story: "استودیو برندینگ با روش ایندکس؛ سایت سوئیسی با جدول کارهای شماره‌دار، preview دنبال‌کنندهٔ نشانگر و ژورنال متنی.",
    design: "ایندکس جدولی سوئیسی: گرید مرئی کم‌رنگ، جدول‌های شماره‌دار با mono، hover-preview تصویری و accent سبز صنوبر.",
    features: ["جدول کارها با cursor-follow preview", "Modal خلاصهٔ پروژه", "فیلتر حوزه", "فازهای خدمات با خروجی دقیق", "ژورنال با مقالهٔ کامل", "فرم پروژه با کد"],
    tech: ["Next.js 15", "Static Export", "Swiss grid", "localStorage Demo"],
    bizType: "other",
    templatePages: "home,work,studio,services,journal,journal-detail,contact",
  },
  "ravand-academy": {
    tagline: "سیلابس شفاف، بازخورد واقعی",
    story: "آکادمی سه مسیر با سیلابس هفته‌به‌هفته؛ سایت آکادمیک با آکاردئون سیلابس، ثبت‌نام نمایشی و فیلتر دوره‌ها.",
    design: "سیلابس آکادمیک: کارت‌های بلند دوره با نوار هفته‌ها، آکاردئون ۸ هفته‌ای و پالت کاغذ گرم/سبز عمیق با خردلی.",
    features: ["فیلتر دوره‌ها (مسیر/سطح/وضعیت)", "سیلابس ۸ هفته آکاردئونی", "ثبت‌نام نمایشی با کد", "«ثبت‌نام‌های من»", "FAQ با جست‌وجو", "پروفایل مدرس‌ها"],
    tech: ["Next.js 15", "Static Export", "Accordion syllabus", "localStorage Demo"],
    bizType: "education",
    templatePages: "home,courses,course-detail,instructors,method,faq,contact",
  },
  "afaq-university": {
    tagline: "پژوهش کوچک اما عمیق",
    story: "دانشگاه غیرانتفاعی چهار دانشکده‌ای؛ سایت نهادی رسمی با چک‌لیست پذیرش تعاملی، تقویم دانشگاه و اخبار فیلترشدنی.",
    design: "نهادی رسمی: display نستعلیق‌گونه (Noto Naskh) + Vazirmatn، پارچمنت با teal آکادمیک، نوار تقویم پذیرش و کارت‌های دانشکده.",
    features: ["چک‌لیست پذیرش با persist و نوار پیشرفت", "فیلتر اخبار (خبر/رویداد/اطلاعیه)", "آکاردئون رشته‌ها", "تقویم پذیرش", "پروژه‌های پژوهشی", "گالری پردیس"],
    tech: ["Next.js 15", "Static Export", "Naskh display font", "localStorage Demo"],
    bizType: "other",
    templatePages: "home,faculties,faculty-detail,admissions,research,news,campus,contact",
  },
  "sabalan-industry": {
    tagline: "ماشین‌آلات بسته‌بندی، ۲۶ سال",
    story: "سازندهٔ ماشین‌آلات صنعتی با کاتالوگ فنی؛ سایت تیرهٔ صنعتی با SVG ایزومتریک تعاملی خط تولید و استعلام فنی.",
    design: "صنعتی ایزومتریک: جدول‌های فنی با mono، SVG hairline با ۵ hotspot قابل‌فوکوس، accent کهربایی ایمنی و گوشه‌های تیز.",
    features: ["فیلتر ماشین‌آلات (دسته/صنعت/ظرفیت)", "SVG ایزومتریک با hotspotهای کیبوردی", "جدول ظرفیت قابل‌مرتب‌سازی", "استعلام فنی با کد", "خط زمانی ۲۶ ساله", "برگهٔ فنی MBR-220 و NM-40"],
    tech: ["Next.js 15", "Static Export", "Interactive SVG", "Dark industrial"],
    bizType: "other",
    templatePages: "home,products,product-detail,capabilities,projects,about,contact",
  },
  raahedad: {
    tagline: "نتیجه تضمین نمی‌شود، روند تضمین می‌شود",
    story: "مؤسسهٔ حقوقی با دو حوزهٔ تخصصی؛ سایت سنگین و رسمی با آکاردئون حوزه‌ها، جدول وکلا با مرتب‌سازی و رزرو مشاوره.",
    design: "حقوقی سنگین: بلوک‌های نقل‌قول مواد قانونی، جدول رسمی وکلا با شمارهٔ پروانهٔ فرضی، پارچمنت با لاجورد مات.",
    features: ["آکاردئون ۶ حوزه با نمونهٔ پرونده", "صفحات تخصصی املاک/تجاری", "جدول وکلا با مرتب‌سازی سابقه", "فیلتر مقالات", "رزرو مشاوره با کد", "چک‌لیست قرارداد سالم"],
    tech: ["Next.js 15", "Static Export", "Formal tables", "localStorage Demo"],
    bizType: "other",
    templatePages: "home,practice-areas,practice-detail,lawyers,articles,article-detail,consultation",
  },
  "reshteh-conf": {
    tagline: "نسخهٔ چهارم — سخت‌افزار مصرفی",
    story: "کنفرانس فناوری با ۳۲ جلسه در ۳ سالن؛ سایت پوستری با شمارش معکوس، برنامهٔ سه‌روزه و خرید تیکت نمایشی.",
    design: "پوستر کنفرانس تیره: تیتر درشت با قرمز صحنه، تایم‌لاین برنامه با ساعت‌های mono و قطرهای دیاگونال کنترل‌شده.",
    features: ["شمارش معکوس تا روز کنفرانس", "برنامهٔ ۳ روزه با تب و مودال جلسه", "فیلتر سخنران‌ها", "خرید تیکت ۳ ردیفه با کد", "بورسیهٔ دانشجویی", "نقشهٔ متنی محل"],
    tech: ["Next.js 15", "Static Export", "Countdown", "localStorage Demo"],
    bizType: "other",
    templatePages: "home,schedule,session-detail,speakers,venue,tickets,contact",
  },
  nazari: {
    tagline: "Photographs of roads, water, and night crossings",
    story: "Fictional landscape photographer portfolio (English site): monochrome gallery with masonry series, lightbox with camera-data captions and a limited-prints edition table.",
    design: "Gallery-quiet monochrome: Fraunces display, black/white with warm-gray hairlines; color lives only inside the photographs; subtle hover scale, reduced-motion safe.",
    features: ["Masonry series with Lightbox", "Keyboard navigation + captions", "Prints edition table", "Prints inquiry with reference code", "Series index with years", "Newsletter validation"],
    tech: ["Next.js 15", "Static Export", "English/LTR", "Fraunces + Inter"],
    bizType: "other",
    templatePages: "home,series,series-detail,about,prints,contact",
  },
};

for (const s of SITES) {
  const m = META[s.id];
  if (!m) throw new Error("missing meta for " + s.id);
  const shotsDir = path.join(SF, "public", "showcase", s.id);
  const hasShots = existsSync(shotsDir) && existsSync(path.join(shotsDir, "home-desktop.webp"));
  // Preserve the bilingual layer (brandEn + translations.{fa,en}) added after
  // the first generation — these live only in the JSON files, not in META.
  const prevPath = path.join(OUT, s.id + ".json");
  let bi = { brandEn: "", translations: {} };
  if (existsSync(prevPath)) {
    try {
      const prev = JSON.parse(readFileSync(prevPath, "utf8"));
      bi.brandEn = typeof prev.brandEn === "string" ? prev.brandEn : "";
      if (prev.translations && typeof prev.translations === "object") bi.translations = prev.translations;
    } catch { /* stale JSON — regenerate without it */ }
  }
  // Bilingual alt trees (0.20.0): every demo also exists in the opposite
  // locale under /demos/<lang>/<id>/ — parse alt-trees.ts for its routes.
  const altSrc = readFileSync("src/lib/alt-trees.ts", "utf8");
  const altMatch = altSrc.match(new RegExp(`altId:\\s*"${s.id}"[\\s\\S]*?lang:\\s*"([^"]+)"[\\s\\S]*?pages:\\s*\\[([^\\]]+)\\]`));
  if (!altMatch) throw new Error("missing alt tree for " + s.id);
  const altLang = altMatch[1];
  const altPages = [...altMatch[2].matchAll(/"([^"]+)"/g)].map((x) => x[1]);
  const hasAltShots = existsSync(path.join(shotsDir, "alt-home-desktop.webp"));
  const json = {
    id: s.id,
    brand: s.brand,
    ...(bi.brandEn ? { brandEn: bi.brandEn } : {}),
    industry: s.industry,
    lang: s.lang,
    accent: s.accent,
    tagline: m.tagline,
    story: m.story,
    designDirection: m.design,
    features: m.features,
    pages: s.pages,
    tech: m.tech,
    ...(Object.keys(bi.translations).length ? { translations: bi.translations } : {}),
    // Self-hosted demos: showcases/out/ is relocated into the main app's
    // public/demos/ by scripts/relocate.mjs (run it after `npm run build`),
    // so every demo lives on OUR domain at /demos/<id>/ — never an external
    // host. Relative URL: works for links, iframes and any deployment origin.
    demoUrl: `/demos/${s.id}/`,
    // Bilingual (0.20.0): the same demo in the opposite language, plus its
    // per-locale route list and screenshots, resolved by the page locale.
    demoUrlAlt: `/demos/${altLang}/${s.id}/`,
    pagesAlt: altPages,
    shotsAlt: hasAltShots
      ? {
          home: `/showcase/${s.id}/alt-home-desktop.webp`,
          shot1: `/showcase/${s.id}/alt-shot-1-desktop.webp`,
          shot2: `/showcase/${s.id}/alt-shot-2-desktop.webp`,
          mobile: `/showcase/${s.id}/alt-home-mobile.webp`,
        }
      : null,
    shots: hasShots
      ? {
          home: `/showcase/${s.id}/home-desktop.webp`,
          shot1: `/showcase/${s.id}/shot-1-desktop.webp`,
          shot2: `/showcase/${s.id}/shot-2-desktop.webp`,
          mobile: `/showcase/${s.id}/home-mobile.webp`,
        }
      : null,
  };
  writeFileSync(path.join(OUT, s.id + ".json"), JSON.stringify(json, null, 2) + "\n");
}
console.log("wrote", SITES.length, "content files to", OUT);
