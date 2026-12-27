// Deterministic, high-quality mock SiteSpec generator.
// Works fully offline; per-businessType templates with believable EN + FA copy.
// No external images anywhere — gradients / SVG placeholders only.

import type {
  SiteLocale,
  SiteSpec,
  SiteSpecPage,
  SiteSpecSection,
} from "../spec";
import { safeSlug } from "../spec";

export type IntakeFile = { filename: string; mime: string };

/** Brand assets declared by the brief (logo / brand guidelines). */
export type IntakeBrandAssets = {
  /** A logo image was uploaded for this site (materialized at plan time). */
  hasLogo: boolean;
  logoFileName?: string;
  logoMime?: string;
  /** Brand-guideline document filenames (colors/fonts/tone — authoritative). */
  brandGuideFileNames?: string[];
};

export type Intake = {
  siteName: string;
  businessType: string;
  description: string;
  audience: string;
  pages: string[];
  contentLocales: SiteLocale[];
  domainMode: "SUBDOMAIN" | "CUSTOM";
  customDomain?: string;
  theme?: "dark" | "light";
  vibe?: string;
  showcaseSlug?: string;
  showcaseSpec?: unknown;
  fileNames?: IntakeFile[];
  /** Logo / brand-guideline declaration (brief step 4). */
  brandAssets?: IntakeBrandAssets;
  /** Free-text brand direction from the brief: colors, fonts, tone, must-keeps. */
  brandNotes?: string;
};

export type BizType =
  | "restaurant"
  | "cafe"
  | "portfolio"
  | "agency"
  | "saas"
  | "store"
  | "clinic"
  | "education"
  | "gym"
  | "real-estate"
  | "blog"
  | "other";

type L = { en: string; fa: string };

type Template = {
  primary: string;
  secondary: string;
  font: "modern" | "elegant" | "classic";
  tagline: L;
  heroTitle: L;
  heroSub: L;
  heroCta: L;
  featuresTitle: L;
  features: { title: L; desc: L }[];
  servicesTitle: L;
  services: { title: L; desc: L; price?: L }[];
  aboutTitle: L;
  aboutBody: { en: string[]; fa: string[] };
  stats: { value: string; label: L }[];
  testimonialsTitle: L;
  testimonials: { quote: L; author: string; role: L }[];
  faqTitle: L;
  faq: { q: L; a: L }[];
  ctaTitle: L;
  ctaSub: L;
  contactSub: L;
  galleryCaptions: { en: string[]; fa: string[] };
  pricingTitle: L;
  plans: { name: L; price: string; period: L; features: { en: string[]; fa: string[] } }[];
  posts: { title: L; excerpt: L; tag: L; date: string }[];
};

const DARK = { bg: "#0C0C14", surface: "#15151F", text: "#ECECF1", muted: "#9CA3AF" };
const LIGHT = { bg: "#FBFAF7", surface: "#FFFFFF", text: "#1C1B22", muted: "#6B7280" };

// ---------- deterministic helpers ----------

export function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

// ---------- templates ----------

const TEMPLATES: Record<BizType, Template> = {
  restaurant: {
    primary: "#C2410C", secondary: "#F59E0B", font: "classic",
    tagline: { en: "Where every plate tells a story", fa: "جایی که هر بشقاب روایتی دارد" },
    heroTitle: { en: "A table worth gathering around", fa: "میزهایی که ارزش جمع‌شدن دارند" },
    heroSub: {
      en: "Seasonal ingredients, open-fire cooking and a wine list curated night by night — in the heart of the old town.",
      fa: "مواد فصلی، آشپزی روی آتش باز و فهرست شرابی که هر شب با وسواس چیده می‌شود — در قلب بافت قدیمی شهر.",
    },
    heroCta: { en: "Reserve a table", fa: "رزرو میز" },
    featuresTitle: { en: "Why guests come back", fa: "چرا مهمانان برمی‌گردند" },
    features: [
      { title: { en: "Open-fire kitchen", fa: "آشپزخانه با آتش باز" }, desc: { en: "Every main course is finished over oak embers for a depth you can taste.", fa: "هر غذای اصلی روی زغال بلوط تمام می‌شود؛ عمقی که در هر لقمه حس می‌کنید." } },
      { title: { en: "Farm-direct produce", fa: "سبزیجات مستقیم از مزرعه" }, desc: { en: "We buy from eight family farms within sixty kilometres — menus change with the harvest.", fa: "از هشت مزرعه خانوادگی در شصت کیلومتری خرید می‌کنیم — منو با فصل برداشت عوض می‌شود." } },
      { title: { en: "Natural wine cellar", fa: "دکه شراب طبیعی" }, desc: { en: "Two hundred labels from small growers, poured by people who visited the vineyards.", fa: "دویست برند از تولیدکنندگان کوچک، به‌دست کسانی که از تاکستان‌ها دیدن کرده‌اند." } },
    ],
    servicesTitle: { en: "Ways to dine with us", fa: "شیوه‌های تجربه‌ی میز ما" },
    services: [
      { title: { en: "Dinner service", fa: "شام کلاسیک" }, desc: { en: "Tuesday to Sunday, six until late. Walk-ins welcome at the bar.", fa: "سه‌شنبه تا یک‌شنبه، از شش تا پاسی از شب. بدون رزرو هم در بار پذیراییم." }, price: { en: "$45 avg", fa: "میانگین ۴۵ دلار" } },
      { title: { en: "Chef's table tasting", fa: "میز سرآشپز" }, desc: { en: "Seven courses served at the pass, narrated by the team that cooked them.", fa: "هفت دور غذا کنار بخش پخت، با روایت تیمی که پخته است." }, price: { en: "$85", fa: "۸۵ دلار" } },
      { title: { en: "Private events", fa: "مراسم خصوصی" }, desc: { en: "The back room seats twenty-four — birthdays, launches and long engagements.", fa: "اتاق پشتی ظرفیت ۲۴ نفر دارد — تولدها، رونمایی‌ها و قرارهای طولانی." } },
    ],
    aboutTitle: { en: "Our story", fa: "داستان ما" },
    aboutBody: {
      en: [
        "We opened in a former printing house with six tables, one oven and a stubborn belief that neighbourhood restaurants matter. A decade later the belief hasn't changed — only the menu has, forty-eight times.",
        "Chef Dana Mehrabi leads a kitchen of eleven. Nothing is frozen, nothing is wasted, and the staff meal is the best-kept secret in the building.",
      ],
      fa: [
        "کار را در یک ساختمان چاپخانه‌ی قدیمی با شش میز، یک تنور و یک باور سرسختانه شروع کردیم: رستوران‌های محله‌ای اهمیت دارند. یک دهه بعد، باور همان است — فقط منو چهل‌وهشت بار عوض شده.",
        "سرآشپز دانا مهرابی رهبری آشپزخانه‌ای یازده‌نفره را بر عهده دارد. هیچ‌چیز منجمد نیست، هیچ‌چیز دور ریخته نمی‌شود و غذای کارکنان، راز پنهان این ساختمان است.",
      ],
    },
    stats: [
      { value: "4.9", label: { en: "Guest rating", fa: "امتیاز مهمانان" } },
      { value: "32", label: { en: "Seats", fa: "ظرفیت" } },
      { value: "7", label: { en: "Courses", fa: "دور غذا" } },
      { value: "2014", label: { en: "Established", fa: "سال تأسیس" } },
    ],
    testimonialsTitle: { en: "From our guests", fa: "از زبان مهمانان" },
    testimonials: [
      { quote: { en: "The tasting menu is the best value in the city. We drive an hour for the ember carrots alone.", fa: "منوی تست بهترین ارزش شهر است. فقط برای هویج‌های آتشی یک ساعت رانندگی می‌کنیم." }, author: "Sara K.", role: { en: "Regular since 2019", fa: "مشتری ثابت از ۲۰۱۹" } },
      { quote: { en: "They remembered my allergy from a visit two years ago. That's hospitality.", fa: "حساسیت من را از دو سال پیش به یاد داشتند. این یعنی مهمان‌نوازی." }, author: "Omid T.", role: { en: "Anniversary dinner", fa: "شام سالگرد" } },
    ],
    faqTitle: { en: "Good to know", fa: "خوب است بدانید" },
    faq: [
      { q: { en: "Do you take walk-ins?", fa: "بدون رزرو هم می‌شود آمد؟" }, a: { en: "Yes — the eight bar seats are always kept for walk-ins from 6pm.", fa: "بله — هشت صندلی بار همیشه از ساعت ۶ برای بدون‌رزروها آزاد است." } },
      { q: { en: "Can you handle dietary needs?", fa: "رژیم‌های خاص را پوشش می‌دهید؟" }, a: { en: "Vegetarian, vegan and gluten-free versions of every course are ready on request.", fa: "نسخه گیاهی، وگان و بدون گلوتن هر دور غذا با درخواست آماده است." } },
      { q: { en: "Is there parking?", fa: "پارکینگ دارید؟" }, a: { en: "Street parking after 7pm is free; a public garage is two minutes away.", fa: "از ساعت ۷ پارکینگ خیابانی رایگان است؛ پارکینگ عمومی دو دقیقه فاصله دارد." } },
    ],
    ctaTitle: { en: "Hungry yet?", fa: "دلتا گرسنه شده؟" },
    ctaSub: { en: "Tables for tonight release at noon. Book yours before they go.", fa: "میزهای امشب ظهر آزاد می‌شوند. قبل از تمام‌شدن رزرو کنید." },
    contactSub: { en: "Reservations, questions or catering — we answer within a day.", fa: "رزرو، سؤال یا کیترینگ — تا یک روز پاسخ می‌دهیم." },
    galleryCaptions: { en: ["Ember carrots", "The pass at service", "Cellar tour", "House sourdough", "Night patio", "Chef's table"], fa: ["هویج آتشی", "خط پخت هنگام سرویس", "تور دکه شراب", "نان خمیر ترش خانه", "حیاط شبانه", "میز سرآشپز"] },
    pricingTitle: { en: "Menus & experiences", fa: "منوها و تجربه‌ها" },
    plans: [
      { name: { en: "Table d'hôte", fa: "منوی ثابت" }, price: "$45", period: { en: "per guest", fa: "برای هر مهمان" }, features: { en: ["Three courses", "Seasonal menu", "Bar seating available"], fa: ["سه دور غذا", "منوی فصلی", "دسترسی به صندلی بار"] } },
      { name: { en: "Chef's table", fa: "میز سرآشپز" }, price: "$85", period: { en: "per guest", fa: "برای هر مهمان" }, features: { en: ["Seven courses", "Wine pairing", "Kitchen narration"], fa: ["هفت دور غذا", "همراهی شراب", "روایت آشپزخانه"] } },
      { name: { en: "Private room", fa: "اتاق خصوصی" }, price: "$900", period: { en: "per evening", fa: "برای هر شب" }, features: { en: ["Up to 24 guests", "Custom menu", "Dedicated staff"], fa: ["تا ۲۴ مهمان", "منوی دلخواه", "تیم اختصاصی"] } },
    ],
    posts: [
      { title: { en: "Spring menu, week two", fa: "منوی بهار، هفته دوم" }, excerpt: { en: "Green garlic is in, the lamb shoulder is back and the pavlova got a rhubarb upgrade.", fa: "سیر سبز رسید، شانه‌ی بره برگشت و پاولووا آپدیت ریواس گرفت." }, tag: { en: "Menu", fa: "منو" }, date: "2025-04-12" },
      { title: { en: "Meet the growers: Kavosh Farm", fa: "آشنایی با تولیدکنندگان: مزرعه کاوش" }, excerpt: { en: "Forty minutes north, three generations, and the tomatoes everyone asks about.", fa: "چهل دقیقه شمال شهر، سه نسل، و گوجه‌هایی که همه درباره‌شان می‌پرسند." }, tag: { en: "Producers", fa: "تولیدکنندگان" }, date: "2025-03-28" },
      { title: { en: "Why we removed service charges", fa: "چرا هزینه سرویس را حذف کردیم" }, excerpt: { en: "A short note on pricing, tips and paying the team properly.", fa: "یادداشتی کوتاه درباره قیمت‌گذاری، انعام و پرداخت درست به تیم." }, tag: { en: "House notes", fa: "یادداشت‌های خانه" }, date: "2025-03-05" },
    ],
  },

  cafe: {
    primary: "#92400E", secondary: "#D97706", font: "classic",
    tagline: { en: "Slow-roasted, small batch, served with a smile", fa: "بریزی آرام، دسته‌های کوچک، با لبخند سرو می‌شود" },
    heroTitle: { en: "Your morning ritual, upgraded", fa: "آیین صبح تو، ارتقا یافته" },
    heroSub: {
      en: "Single-origin espresso, pastry baked before sunrise, and corners quiet enough to think in.",
      fa: "اسپرسو تک‌خاستگاه، شیرینی‌هایی که پیش از طلوع پخته شده‌اند و گوشه‌هایی به‌آرامیِ کافی برای فکر کردن.",
    },
    heroCta: { en: "See the menu", fa: "دیدن منو" },
    featuresTitle: { en: "The house rules", fa: "قوانین خانه" },
    features: [
      { title: { en: "Single-origin beans", fa: "دانه تک‌خاستگاه" }, desc: { en: "Eighteen rotating origins roasted in-house every Monday, never older than ten days.", fa: "هجده خاستگاه چرخشی که هر دوشنبه در همین‌جا برشته می‌شوند؛ هیچ‌وقت بیش از ده روز کهنه نیستند." } },
      { title: { en: "Pastry before sunrise", fa: "شیرینی پیش از طلوع" }, desc: { en: "The oven starts at 4am. Croissants are gone by 10 — that's the deal.", fa: "تنور ساعت ۴ روشن است. کراسان‌ها تا ساعت ۱۰ تمام می‌شوند — قرارداد همین است." } },
      { title: { en: "Room to breathe", fa: "جایی برای نفس کشیدن" }, desc: { en: "Laptops welcome until 5pm, then the speakers go low and the board games come out.", fa: "لپ‌تاپ تا ساعت ۵ خوش‌آمد است، بعد اسپیکرها آرام و تخته‌های بازی بیرون می‌آیند." } },
    ],
    servicesTitle: { en: "More than coffee", fa: "بیشتر از قهوه" },
    services: [
      { title: { en: "Brew workshops", fa: "کارگاه دم‌آوری" }, desc: { en: "Saturday mornings: V60, AeroPress and the science of water.", fa: "شنبه‌های صبح: V60، آیروپرس و علم آب." }, price: { en: "$25", fa: "۲۵ دلار" } },
      { title: { en: "Office catering", fa: "پذیرایی دفتری" }, desc: { en: "Coffee urns, pastry boxes and a barista who shows up early.", fa: "قهوه‌دان‌ها، جعبه شیرینی و باریستایی که زود می‌رسد." } },
      { title: { en: "Bean subscriptions", fa: "اشتراک دانه" }, desc: { en: "A fresh 250g bag at your door every second Friday.", fa: "هر دو جمعه یک‌بار، کیسه ۲۵۰ گرمی تازه درِ خانه." } },
    ],
    aboutTitle: { en: "From a cart to a corner", fa: "از یک وانت تا یک گوشه" },
    aboutBody: {
      en: [
        "We started as a bicycle cart outside the central library in 2016, pouring one thing well: a proper flat white. The corner shop came three years later, the roastery two years after that.",
        "Twelve people work here now. We still taste every batch before it ships and every shot before it's called 'good'.",
      ],
      fa: [
        "کار را سال ۲۰۱۶ با یک وانت دوچرخه جلوی کتابخانه مرکزی شروع کردیم و یک چیز را خوب درست می‌کردیم: فلت وایت درست و حسابی. فروشگاه گوشه سه سال بعد آمد و رُستری دو سال بعد از آن.",
        "حالا دوازده نفر اینجا کار می‌کنند. هنوز هر بچ را قبل از ارسال مزه می‌کنیم و هر شات را قبل از اینکه بگوییم «خوب» امتحان می‌کنیم.",
      ],
    },
    stats: [
      { value: "4.8", label: { en: "Guest rating", fa: "امتیاز مهمانان" } },
      { value: "18", label: { en: "Coffee origins", fa: "خاستگاه قهوه" } },
      { value: "250+", label: { en: "Cups a day", fa: "فنجان در روز" } },
      { value: "2016", label: { en: "Since", fa: "از سال" } },
    ],
    testimonialsTitle: { en: "Regulars say", fa: "مشتری‌های ثابت می‌گویند" },
    testimonials: [
      { quote: { en: "The only flat white in town that survives the walk home without me drinking it first.", fa: "تنها فلت وایت شهری که تا خانه دوام می‌آورد — البته اگر اول خودم نخورم‌اش." }, author: "Nima R.", role: { en: "Every morning", fa: "هر روز صبح" } },
      { quote: { en: "I wrote half my thesis at the window table. The staff never once rushed me.", fa: "نصف تزم را پشت میز کنار پنجره نوشتم. هیچ‌بار عجله‌ام ندادند." }, author: "Elham S.", role: { en: "Student plan member", fa: "عضو پلن دانشجویی" } },
    ],
    faqTitle: { en: "Quick answers", fa: "پاسخ‌های سریع" },
    faq: [
      { q: { en: "Do you roast your own beans?", fa: "خودتان دانه‌ها را برشته می‌کنید؟" }, a: { en: "Yes — Mondays and Thursdays. You can watch from the bar.", fa: "بله — دوشنبه‌ها و پنج‌شنبه‌ها. از کنار بار می‌توانید تماشا کنید." } },
      { q: { en: "Is there decaf?", fa: "قهوه بدون کافئین دارید؟" }, a: { en: "Always one decaf origin on grinder four, never stale.", fa: "همیشه یک خاستگاه بدون کافئین روی آسیاب چهارم هست، تازه‌ی تازه." } },
      { q: { en: "Can I book the space?", fa: "می‌شود فضا را رزرو کرد؟" }, a: { en: "Evenings after 6pm are bookable for groups up to twenty.", fa: "عصرها بعد از ۶ برای گروه‌های تا بیست نفر قابل رزرو است." } },
    ],
    ctaTitle: { en: "First cup's on us", fa: "فنجان اول مهمان ما" },
    ctaSub: { en: "Show this page at the counter for a free filter coffee. No catch.", fa: "این صفحه را پیشِ پیشخوان نشان بدهید؛ یک قهوه دمی مهمان ما. بدون شروط پنهان." },
    contactSub: { en: "Wholesale, events or just saying hi.", fa: "عمده‌فروشی، رویدادها یا فقط سلام." },
    galleryCaptions: { en: ["Morning pour", "The roastery", "Window seats", "Croissant tray", "Latte art hour", "Back garden"], fa: ["دم صبحگاهی", "رُستری", "صندلی‌های پنجره", "سینی کراسان", "ساعت لاته‌آرت", "باغ پشتی"] },
    pricingTitle: { en: "Subscriptions", fa: "اشتراک‌ها" },
    plans: [
      { name: { en: "Solo", fa: "تکی" }, price: "$18", period: { en: "per month", fa: "ماهانه" }, features: { en: ["1 × 250g bag", "Roaster's pick", "Free local delivery"], fa: ["یک کیسه ۲۵۰ گرمی", "انتخاب رُستر", "ارسال رایگان محلی"] } },
      { name: { en: "Duo", fa: "دوتایی" }, price: "$32", period: { en: "per month", fa: "ماهانه" }, features: { en: ["2 × 250g bags", "Origin of the month card", "Brew guide"], fa: ["دو کیسه ۲۵۰ گرمی", "کارت خاستگاه ماه", "راهنمای دم‌آوری"] } },
      { name: { en: "Office", fa: "دفتری" }, price: "$70", period: { en: "per month", fa: "ماهانه" }, features: { en: ["1kg weekly", "Pastry box Friday", "Equipment loan"], fa: ["هر هفته یک کیلو", "جعبه شیرینی جمعه‌ها", "امانت تجهیزات"] } },
    ],
    posts: [
      { title: { en: "Why 94°C changed our espresso", fa: "چرا ۹۴ درجه اسپرسوی ما را عوض کرد" }, excerpt: { en: "A two-month dial-in diary and what finally settled it.", fa: "دو ماه تنظیم‌نویسی و اینکه در نهایت چه چیزی جا افتاد." }, tag: { en: "Brewing", fa: "دم‌آوری" }, date: "2025-04-02" },
      { title: { en: "Origin trip: Kirinyaga", fa: "سفر خاستگاه: کیرینیاگا" }, excerpt: { en: "Notes from the washing stations and the farmers we buy from.", fa: "یادداشت‌هایی از ایستگاه‌های شست‌وشو و کشاورزانی که از آن‌ها خرید می‌کنیم." }, tag: { en: "Origins", fa: "خاستگاه‌ها" }, date: "2025-03-14" },
      { title: { en: "Pastry schedule, spring", fa: "برنامه شیرینی، بهار" }, excerpt: { en: "What comes out of the oven and on which days.", fa: "چه چیزی از تنور بیرون می‌آید و در چه روزهایی." }, tag: { en: "Bakery", fa: "نان‌خانه" }, date: "2025-02-27" },
    ],
  },

  portfolio: {
    primary: "#8B5CF6", secondary: "#22D3EE", font: "elegant",
    tagline: { en: "Selected work, made with intention", fa: "کارهای منتخب، ساخته‌شده با قصد" },
    heroTitle: { en: "Design that earns attention", fa: "طراحی‌ای که توجه را می‌گیرد" },
    heroSub: {
      en: "Independent product designer working with founders on interfaces, identity and the space between them.",
      fa: "طراح محصول مستقل؛ با بنیان‌گذارها روی رابط، هویت و فاصله‌ی بین این دو کار می‌کنم.",
    },
    heroCta: { en: "View selected work", fa: "دیدن کارهای منتخب" },
    featuresTitle: { en: "How I work", fa: "شیوه کار من" },
    features: [
      { title: { en: "Small scope, deep focus", fa: "دامنه کوچک، تمرکز عمیق" }, desc: { en: "Two projects at a time, never more. You get the version of me that reads everything.", fa: "هر بار دو پروژه، نه بیشتر. نسخه‌ای از من را می‌گیرید که همه‌چیز را می‌خواند." } },
      { title: { en: "Prototype first", fa: "اول نمونه‌ی اولیه" }, desc: { en: "Ideas become clickable within days, not decks. Arguments end faster that way.", fa: "ایده‌ها ظرف چند روز کلیک‌پذیر می‌شوند، نه اسلاید. بحث‌ها هم زودتر تمام می‌شوند." } },
      { title: { en: "Ship with you", fa: "همراه تیم تا انتشار" }, desc: { en: "I stay through engineering hand-off — files, tokens, and the awkward questions.", fa: "تا تحویل به مهندسی می‌مانم — فایل‌ها، توکن‌ها و سؤال‌های ناخوشایند." } },
    ],
    servicesTitle: { en: "Engagements", fa: "همکاری‌ها" },
    services: [
      { title: { en: "Product design sprint", fa: "اسپرینت طراحی محصول" }, desc: { en: "Two weeks from brief to tested prototype.", fa: "دو هفته از بریف تا نمونه‌ی آزموده‌شده." }, price: { en: "from $6k", fa: "از ۶ هزار دلار" } },
      { title: { en: "Identity & design system", fa: "هویت و سیستم طراحی" }, desc: { en: "Logo, tokens, components and the rules that keep them alive.", fa: "لوگو، توکن‌ها، کامپوننت‌ها و قواعدی که زنده نگه‌شان می‌دارد." }, price: { en: "from $9k", fa: "از ۹ هزار دلار" } },
      { title: { en: "Design partner retainer", fa: "همکاری مستمر" }, desc: { en: "Two days a week, embedded with your team.", fa: "دو روز در هفته، درون تیم شما." }, price: { en: "$4k/mo", fa: "۴ هزار دلار در ماه" } },
    ],
    aboutTitle: { en: "About", fa: "درباره من" },
    aboutBody: {
      en: [
        "Nine years across three startups and one stubbornly independent practice. I care about the unglamorous parts: empty states, loading states, and the moment a user decides to trust you.",
        "Based in the city, working worldwide. Coffee conversations welcome before any contract.",
      ],
      fa: [
        "نه سال تجربه در سه استارتاپ و یک کار مستقل سرسختانه. قسمت‌های کم‌زرق‌وبرق برایم مهم‌اند: حالت‌های خالی، حالت‌های بارگذاری و لحظه‌ای که کاربر تصمیم می‌گیرد به شما اعتماد کند.",
        "ساکن همین شهرم، با دنیا کار می‌کنم. پیش از هر قراردادی، یک گفت‌وگوی قهوه‌ای خوش‌آمد است.",
      ],
    },
    stats: [
      { value: "40+", label: { en: "Projects shipped", fa: "پروژه منتشرشده" } },
      { value: "9 yrs", label: { en: "Practice", fa: "سال تجربه" } },
      { value: "12", label: { en: "Awards & features", fa: "جایزه و منتخب" } },
      { value: "3", label: { en: "Startups scaled", fa: "استارتاپ مقیاس‌یافته" } },
    ],
    testimonialsTitle: { en: "Client words", fa: "گفته‌ی مشتری‌ها" },
    testimonials: [
      { quote: { en: "She prototyped our onboarding in four days; conversion jumped 23% the week it shipped.", fa: "مسیر عضویت ما را در چهار روز نمونه‌سازی کرد؛ نرخ تبدیل در همان هفته ۲۳٪ بالا رفت." }, author: "Lena Fischer", role: { en: "CEO, Fieldnote", fa: "مدیرعامل، Fieldnote" } },
      { quote: { en: "The most honest design feedback we've ever paid for.", fa: "صادقانه‌ترین بازخورد طراحی‌ای که تا حالا پول بابتش داده‌ایم." }, author: "Marc Delacroix", role: { en: "Founder, Studio Ouest", fa: "بنیان‌گذار، Studio Ouest" } },
    ],
    faqTitle: { en: "Common questions", fa: "پرسش‌های رایج" },
    faq: [
      { q: { en: "What's your availability?", fa: "ظرفیت آزاد دارید؟" }, a: { en: "One slot opens next month. Join the waitlist early.", fa: "ماه آینده یک ظرفیت باز می‌شود. زودتر در لیست انتظار ثبت‌نام کنید." } },
      { q: { en: "Do you work with agencies?", fa: "با آژانس‌ها هم کار می‌کنید؟" }, a: { en: "Yes, as a white-label lead under NDA.", fa: "بله، به‌صورت بی‌نام و زیر توافق محرمانگی." } },
      { q: { en: "Fixed price or hourly?", fa: "قیمت ثابت یا ساعتی؟" }, a: { en: "Fixed by scope. Surprises belong in the work, not the invoice.", fa: "ثابت بر اساس دامنه کار. تعجب باید در اثر باشد، نه در فاکتور." } },
    ],
    ctaTitle: { en: "Have something worth building?", fa: "چیزی ارزش ساختن دارد؟" },
    ctaSub: { en: "Tell me about it in five sentences. I reply to every serious note.", fa: "در پنج جمله برایم بنویسید. به هر پیام جدی پاسخ می‌دهم." },
    contactSub: { en: "Projects, collaborations, talks.", fa: "پروژه، همکاری، سخنرانی." },
    galleryCaptions: { en: ["Fieldnote onboarding", "Ouest identity", "Ledger dashboard", "Museum wayfinding", "Type specimens", "Motion studies"], fa: ["مسیر عضویت Fieldnote", "هویت Ouest", "داشبورد Ledger", "مسیریابی موزه", "نمونه‌های تایپ", "مطالعات موشن"] },
    pricingTitle: { en: "Engagement tiers", fa: "سطوح همکاری" },
    plans: [
      { name: { en: "Sprint", fa: "اسپرینت" }, price: "$6,000", period: { en: "2 weeks", fa: "۲ هفته" }, features: { en: ["One focused problem", "Tested prototype", "Hand-off docs"], fa: ["یک مسئله متمرکز", "نمونه‌ی آزموده‌شده", "مستندات تحویل"] } },
      { name: { en: "System", fa: "سیستم" }, price: "$9,000", period: { en: "4–6 weeks", fa: "۴ تا ۶ هفته" }, features: { en: ["Identity + tokens", "Component library", "Team training"], fa: ["هویت و توکن‌ها", "کتابخانه کامپوننت", "آموزش تیم"] } },
      { name: { en: "Partner", fa: "شریک" }, price: "$4,000", period: { en: "per month", fa: "ماهانه" }, features: { en: ["8 days/month", "Priority slot", "Async reviews"], fa: ["۸ روز در ماه", "اولویت زمانی", "بازبینی‌های غیرهمزمان"] } },
    ],
    posts: [
      { title: { en: "The empty state is the product", fa: "حالت خالی، خودِ محصول است" }, excerpt: { en: "Nobody screenshots your dashboard when it's empty — but that's when it matters most.", fa: "کسی از داشبورد خالی اسکرین‌شات نمی‌گیرد — اما همان‌جا بیشترین اهمیت را دارد." }, tag: { en: "Essay", fa: "جستار" }, date: "2025-04-06" },
      { title: { en: "Pricing design work without lying to yourself", fa: "قیمت‌گذاری کار طراحی بدون فریب خود" }, excerpt: { en: "Scope math, buffer honesty and walking away politely.", fa: "حساب دامنه کار، صداقت در حاشیه امن و رفتن محترمانه." }, tag: { en: "Practice", fa: "کارگاه" }, date: "2025-03-19" },
      { title: { en: "Notes from shipping three dark modes", fa: "یادداشت انتشار سه تم تیره" }, excerpt: { en: "Tokens, contrast audits and the users who set brightness to zero.", fa: "توکن‌ها، ممیزی کنتراست و کاربرانی که روشنایی را صفر می‌کنند." }, tag: { en: "Craft", fa: "مهارت" }, date: "2025-02-22" },
    ],
  },

  agency: {
    primary: "#6366F1", secondary: "#EC4899", font: "elegant",
    tagline: { en: "Strategy, brand and product under one roof", fa: "استراتژی، برند و محصول زیر یک سقف" },
    heroTitle: { en: "We build brands that move markets", fa: "برندهایی می‌سازیم که بازارها را جابه‌جا می‌کنند" },
    heroSub: {
      en: "A fourteen-person studio for companies at inflection points — launches, pivots and the bold second act.",
      fa: "یک استودیوی چهارده‌نفره برای شرکت‌هایی در نقطه‌ی تحول — رونمایی‌ها، چرخش‌ها و پرده‌ی دوم جسورانه.",
    },
    heroCta: { en: "Start a project", fa: "شروع پروژه" },
    featuresTitle: { en: "What you get", fa: "چه چیزی می‌گیرید" },
    features: [
      { title: { en: "Research before pixels", fa: "پژوهش پیش از پیکسل" }, desc: { en: "Two weeks of interviews and market teardown before anything gets designed.", fa: "دو هفته مصاحبه و کالبدشکافی بازار پیش از هر طراحی." } },
      { title: { en: "Senior-only teams", fa: "تیم تمام‌سنیور" }, desc: { en: "No juniors learning on your budget. Average experience: nine years.", fa: "بدون جونیوری که با بودجه شما یاد بگیرد. میانگین تجربه: نه سال." } },
      { title: { en: "Outcomes, not decks", fa: "نتیجه، نه اسلاید" }, desc: { en: "Every engagement ends with shipped work and a measured before/after.", fa: "هر همکاری با کار منتشرشده و عدد قبل/بعد تمام می‌شود." } },
    ],
    servicesTitle: { en: "Services", fa: "خدمات" },
    services: [
      { title: { en: "Brand & positioning", fa: "برند و جایگاه‌یابی" }, desc: { en: "Naming, identity systems and the story sales teams can actually repeat.", fa: "نام‌گذاری، سیستم هویت و داستانی که تیم فروش واقعا بتواند تکرار کند." } },
      { title: { en: "Digital products", fa: "محصولات دیجیتال" }, desc: { en: "Web platforms and apps designed and built with our engineering partners.", fa: "پلتفرم‌های وب و اپلیکیشن، طراحی و ساخته‌شده با همکاران مهندسی‌مان." } },
      { title: { en: "Launch campaigns", fa: "کمپین رونمایی" }, desc: { en: "Go-to-market creative, landing systems and the analytics to prove it.", fa: "خلاقیت ورود به بازار، سیستم لندینگ و تحلیلی که اثباتش می‌کند." } },
    ],
    aboutTitle: { en: "The studio", fa: "استودیو" },
    aboutBody: {
      en: [
        "Founded in 2018 by two refugees from big-agency life. We kept the craft and deleted the politics: no account layers, no 40-page decks, no meetings without an owner.",
        "Fourteen people, three time zones, one shared obsession — work that survives contact with reality.",
      ],
      fa: [
        "در سال ۲۰۱۸ توسط دو نفر فراری از زندگی آژانس‌های بزرگ ساخته شد. مهارت را نگه داشتیم و سیاست را حذف کردیم: بدون لایه‌های «اکانت»، بدون اسلایدهای ۴۰ صفحه‌ای، بدون جلسه‌ی بی‌صاحب.",
        "چهارده نفر، سه منطقه‌ی زمانی، یک وسواس مشترک — کاری که در تماس با واقعیت زنده بماند.",
      ],
    },
    stats: [
      { value: "70+", label: { en: "Launches", fa: "رونمایی" } },
      { value: "14", label: { en: "People", fa: "نفر" } },
      { value: "3×", label: { en: "Avg. pipeline lift", fa: "میانگین رشد پایپ‌لاین" } },
      { value: "2018", label: { en: "Founded", fa: "سال تأسیس" } },
    ],
    testimonialsTitle: { en: "Clients on record", fa: "رکورد مشتری‌ها" },
    testimonials: [
      { quote: { en: "They rebuilt our brand in ten weeks and our close rate doubled in the quarter that followed.", fa: "برند ما را در ده هفته بازسازی کردند و نرخ بسته‌شدن قرارداد در فصل بعد دو برابر شد." }, author: "Priya Nair", role: { en: "CRO, Meridian", fa: "مدیر درآمد، Meridian" } },
      { quote: { en: "The only agency that ever told us to spend less.", fa: "تنها آژانسی که گفت پول کمتری خرج کنید." }, author: "Jonas Weber", role: { en: "CEO, Klarheit", fa: "مدیرعامل، Klarheit" } },
    ],
    faqTitle: { en: "Working with us", fa: "همکاری با ما" },
    faq: [
      { q: { en: "What's the minimum engagement?", fa: "کمترین حجم همکاری؟" }, a: { en: "Six-week brand sprint, from $24k.", fa: "اسپرینت برند شش‌هفته‌ای، از ۲۴ هزار دلار." } },
      { q: { en: "Do you handle development?", fa: "توسعه را خودتان انجام می‌دهید؟" }, a: { en: "Through vetted engineering partners we've shipped with for years.", fa: "از طریق همکاران مهندسی تاییدشده که سال‌ها با آن‌ها کار کرده‌ایم." } },
      { q: { en: "Who owns the work?", fa: "مالکیت اثر با کیست؟" }, a: { en: "You do. Full files and IP transfer on final payment.", fa: "شما. انتقال کامل فایل‌ها و مالکیت پس از تسویه نهایی." } },
    ],
    ctaTitle: { en: "Let's find your inflection point", fa: "نقطه‌ی تحول شما را پیدا کنیم" },
    ctaSub: { en: "A 30-minute call, a candid read on your position, zero sales script.", fa: "یک تماس ۳۰ دقیقه‌ای، یک خوانش صادقانه از جایگاه شما، بدون متن فروش." },
    contactSub: { en: "New business, partnerships, press.", fa: "کسب‌وکار جدید، همکاری، رسانه." },
    galleryCaptions: { en: ["Meridian rebrand", "Klarheit platform", "Nova campaign", "Atlas identity", "Pulse launch film", "Orbit packaging"], fa: ["بازطراحی Meridian", "پلتفرم Klarheit", "کمپین Nova", "هویت Atlas", "فیلم رونمایی Pulse", "بسته‌بندی Orbit"] },
    pricingTitle: { en: "Engagements", fa: "بسته‌های همکاری" },
    plans: [
      { name: { en: "Brand sprint", fa: "اسپرینت برند" }, price: "$24k", period: { en: "6 weeks", fa: "۶ هفته" }, features: { en: ["Research + positioning", "Identity system", "Launch kit"], fa: ["پژوهش و جایگاه‌یابی", "سیستم هویت", "کیت رونمایی"] } },
      { name: { en: "Product build", fa: "ساخت محصول" }, price: "$48k", period: { en: "10–14 weeks", fa: "۱۰ تا ۱۴ هفته" }, features: { en: ["UX + UI", "Engineering partner", "Analytics setup"], fa: ["UX و UI", "همکار مهندسی", "راه‌اندازی تحلیل"] } },
      { name: { en: "Growth retainer", fa: "همکاری رشد" }, price: "$9k", period: { en: "per month", fa: "ماهانه" }, features: { en: ["Ongoing creative", "Experiment cadence", "Quarterly strategy"], fa: ["خلاقیت مستمر", "ریتم آزمایش", "استراتژی فصلی"] } },
    ],
    posts: [
      { title: { en: "The pitch deck is dead. Long live the working session.", fa: "جلسه‌ی کاری جای جلسه‌ی فروش را گرفت." }, excerpt: { en: "Why we stopped presenting and started co-working in the first meeting.", fa: "چرا ارائه را کنار گذاشتیم و از جلسه‌ی اول هم‌فکری را شروع کردیم." }, tag: { en: "Point of view", fa: "دیدگاه" }, date: "2025-04-09" },
      { title: { en: "Positioning for companies with two audiences", fa: "جایگاه‌یابی برای شرکت‌هایی با دو مخاطب" }, excerpt: { en: "The two-column trick that resolves most B2B2C identity fights.", fa: "ترفند دوستونه‌ای که بیشتر جنگ‌های هویتی B2B2C را حل می‌کند." }, tag: { en: "Strategy", fa: "استراتژی" }, date: "2025-03-21" },
      { title: { en: "Annual report: what 70 launches taught us", fa: "گزارش سالانه: هفتاد رونمایی چه چیزی به ما آموخت" }, excerpt: { en: "Patterns across industries, budgets and the launches that flopped.", fa: "الگوهایی میان صنعت‌ها، بودجه‌ها و رونمایی‌های شکست‌خورده." }, tag: { en: "Studio", fa: "استودیو" }, date: "2025-01-30" },
    ],
  },

  saas: {
    primary: "#6366F1", secondary: "#22D3EE", font: "modern",
    tagline: { en: "The all-in-one workspace for modern teams", fa: "فضای کاری همه‌کاره برای تیم‌های مدرن" },
    heroTitle: { en: "Ship faster with fewer tools", fa: "با ابزار کمتر، سریع‌تر منتشر شوید" },
    heroSub: {
      en: "Planning, docs and delivery in one workspace your team will actually open on Monday mornings.",
      fa: "برنامه‌ریزی، مستندات و تحویل در یک فضای کاری که تیم واقعا دوشنبه‌صبح‌ها بازش می‌کند.",
    },
    heroCta: { en: "Start free", fa: "رایگان شروع کنید" },
    featuresTitle: { en: "Built for the way teams work", fa: "ساخته‌شده برای شیوه کار تیم‌ها" },
    features: [
      { title: { en: "Docs that connect to work", fa: "مستنداتی که به کار وصل‌اند" }, desc: { en: "Every doc links to tasks, owners and deadlines — no more stale wikis.", fa: "هر سند به تسک، مسئول و ضرب‌الاجل وصل است — دیگر ویکی‌های کهنه نداریم." } },
      { title: { en: "Automations without code", fa: "اتوماسیون بدون کد" }, desc: { en: "Route work with triggers your ops lead can build in five minutes.", fa: "کار را با تریگرهایی جابه‌جا کنید که مدیر عملیات پنج دقیقه‌ای می‌سازد." } },
      { title: { en: "Insights on autopilot", fa: "بینش خودکار" }, desc: { en: "Weekly digest of what moved, what stalled and who needs a hand.", fa: "خلاصه‌ی هفتگی از چه چیزی جلو رفت، چه چیزی گیر کرد و کی به کمک نیاز دارد." } },
    ],
    servicesTitle: { en: "Plans for every stage", fa: "پلن برای هر مرحله" },
    services: [
      { title: { en: "Onboarding & migration", fa: "راه‌اندازی و مهاجرت" }, desc: { en: "We import from your current stack in under a day.", fa: "در کمتر از یک روز از ابزار فعلی وارد می‌کنیم." } },
      { title: { en: "Team training", fa: "آموزش تیم" }, desc: { en: "Live sessions that turn skeptics into power users.", fa: "جلسات زنده‌ای که شکاک‌ها را به کاربران حرفه‌ای بدل می‌کند." } },
      { title: { en: "Enterprise rollout", fa: "استقرار سازمانی" }, desc: { en: "SSO, audit logs and a dedicated success manager.", fa: "SSO، لاگ ممیزی و مدیر موفقیت اختصاصی." } },
    ],
    aboutTitle: { en: "Why we built this", fa: "چرا ساختیم" },
    aboutBody: {
      en: [
        "We spent years paying for seven tools that didn't talk to each other, then built the workspace we wished existed: fast, boring in the right ways, and priced without ambush.",
        "Today 4,000 teams run their week here — from two-person studios to 600-seat support orgs.",
      ],
      fa: [
        "سال‌ها بابت هفت ابزار ناهم‌خوان پول دادیم و بعد فضای کاری‌ای را ساختیم که آرزویش را داشتیم: سریع، در جای درست خسته‌کننده و بدون قیمت‌گذاری کمین‌گر.",
        "امروز چهار هزار تیم هفته‌شان را اینجا می‌گذرانند — از استودیوهای دونفره تا سازمان‌های ۶۰۰ نفره پشتیبانی.",
      ],
    },
    stats: [
      { value: "4,000+", label: { en: "Teams", fa: "تیم" } },
      { value: "99.98%", label: { en: "Uptime", fa: "پایداری" } },
      { value: "12 min", label: { en: "Median setup", fa: "میانه راه‌اندازی" } },
      { value: "40%", label: { en: "Fewer tools", fa: "ابزار کمتر" } },
    ],
    testimonialsTitle: { en: "Teams switched and stayed", fa: "تیم‌های مهاجرت‌کرده و مانده" },
    testimonials: [
      { quote: { en: "We cancelled four subscriptions the week we moved. Finance noticed before engineering did.", fa: "همان هفته‌ی مهاجرت چهار اشتراک را لغو کردیم. مالی زودتر از مهندسی متوجه شد." }, author: "Ravi Menon", role: { en: "VP Engineering, Copperline", fa: "معاون مهندسی، Copperline" } },
      { quote: { en: "Monday planning went from 90 minutes to 20. Nobody misses the old ritual.", fa: "برنامه‌ریزی دوشنبه از ۹۰ دقیقه به ۲۰ رسید. هیچ‌کس آیین قدیمی را دل‌تنگ نمی‌شود." }, author: "Ana Kovač", role: { en: "Head of Product, Tidepool", fa: "مدیر محصول، Tidepool" } },
    ],
    faqTitle: { en: "Questions, answered", fa: "پرسش‌ها، پاسخ‌ها" },
    faq: [
      { q: { en: "Is there a free plan?", fa: "پلن رایگان دارد؟" }, a: { en: "Up to 10 members, unlimited docs. No credit card.", fa: "تا ۱۰ عضو، مستندات نامحدود. بدون کارت بانکی." } },
      { q: { en: "Where is data hosted?", fa: "داده‌ها کجا نگه‌داری می‌شود؟" }, a: { en: "EU or US regions, your choice, with daily encrypted backups.", fa: "منطقه اروپا یا آمریکا، انتخاب شما، با بکاپ رمزنگاری‌شده روزانه." } },
      { q: { en: "Can we export everything?", fa: "می‌توانیم همه‌چیز را ببریم بیرون؟" }, a: { en: "One-click full export, any time, no lock-in.", fa: "خروجی کامل با یک کلیک، هر زمان، بدون قفل." } },
    ],
    ctaTitle: { en: "Your team's Monday, fixed", fa: "دوشنبه‌ی تیم شما، درست می‌شود" },
    ctaSub: { en: "Free for 14 days. Import your projects and see the difference by lunch.", fa: "۱۴ روز رایگان. پروژه‌ها را وارد کنید و تا ناهار تفاوت را ببینید." },
    contactSub: { en: "Sales, support and security reviews.", fa: "فروش، پشتیبانی و بررسی امنیتی." },
    galleryCaptions: { en: ["Roadmap view", "Doc editor", "Automation builder", "Mobile app", "Insights dashboard", "Dark mode"], fa: ["نمای نقشه راه", "ویرایشگر سند", "سازنده اتوماسیون", "اپ موبایل", "داشبورد بینش", "حالت تیره"] },
    pricingTitle: { en: "Simple pricing", fa: "قیمت‌گذاری ساده" },
    plans: [
      { name: { en: "Free", fa: "رایگان" }, price: "$0", period: { en: "forever", fa: "همیشه" }, features: { en: ["Up to 10 members", "Unlimited docs", "Community support"], fa: ["تا ۱۰ عضو", "مستندات نامحدود", "پشتیبانی انجمنی"] } },
      { name: { en: "Team", fa: "تیم" }, price: "$9", period: { en: "per member / month", fa: "به‌ازای هر عضو در ماه" }, features: { en: ["Automations", "Guests & clients", "Priority support"], fa: ["اتوماسیون", "مهمان و مشتری", "پشتیبانی اولویت‌دار"] } },
      { name: { en: "Business", fa: "سازمانی" }, price: "$19", period: { en: "per member / month", fa: "به‌ازای هر عضو در ماه" }, features: { en: ["SSO & audit logs", "Advanced permissions", "Success manager"], fa: ["SSO و لاگ ممیزی", "دسترسی‌های پیشرفته", "مدیر موفقیت"] } },
    ],
    posts: [
      { title: { en: "Changelog: automations 2.0", fa: "تغییرات: اتوماسیون ۲.۰" }, excerpt: { en: "Triggers on form submits, multi-step flows and 30 new templates.", fa: "تریگر روی ارسال فرم، جریان‌های چندمرحله‌ای و ۳۰ قالب جدید." }, tag: { en: "Changelog", fa: "تغییرات" }, date: "2025-04-15" },
      { title: { en: "How Tidepool cut meeting load 40%", fa: "چگونه Tidepool جلسات را ۴۰٪ کم کرد" }, excerpt: { en: "A customer story about async rituals that actually stick.", fa: "روایتی مشتری درباره آیین‌های غیرهمزمانی که واقعا جا می‌افتند." }, tag: { en: "Customers", fa: "مشتریان" }, date: "2025-03-25" },
      { title: { en: "Our uptime philosophy", fa: "فلسفه پایداری ما" }, excerpt: { en: "Why we ship on Fridays anyway, and how we sleep at night.", fa: "چرا با این حال جمعه‌ها انتشار می‌دهیم و چگونه شب‌ها خواب راحتی داریم." }, tag: { en: "Engineering", fa: "مهندسی" }, date: "2025-03-02" },
    ],
  },

  store: {
    primary: "#059669", secondary: "#F59E0B", font: "modern",
    tagline: { en: "Everyday essentials, honestly made", fa: "ملزومات روزمره، صادقانه ساخته‌شده" },
    heroTitle: { en: "Goods that outlast trends", fa: "کالاهایی از مد جاافتاده‌ترند" },
    heroSub: {
      en: "Small-batch homeware from makers we visit in person. Repairs, not replacements.",
      fa: "کالاهای خانه‌ای کوچک‌دسته از سازنده‌هایی که حضوری به آن‌ها سر می‌زنیم. تعمیر، نه جایگزینی.",
    },
    heroCta: { en: "Shop the collection", fa: "خرید مجموعه" },
    featuresTitle: { en: "Why shop here", fa: "چرا از ما خرید کنید" },
    features: [
      { title: { en: "Ten-year repair promise", fa: "قول تعمیر ده‌ساله" }, desc: { en: "Anything breaks, we fix it or replace it. Free, forever.", fa: "هر چیزی بشکند، تعمیر یا جایگزین می‌کنیم. رایگان، همیشه." } },
      { title: { en: "Makers we know", fa: "سازنده‌هایی که می‌شناسیم" }, desc: { en: "Every workshop visited in person. Every wage audited.", fa: "هر کارگاه حضوری بازدید شده. هر دستمزد ممیزی شده." } },
      { title: { en: "Plastic-free shipping", fa: "ارسال بدون پلاستیک" }, desc: { en: "Recycled kraft, paper tape, and a note instead of foam.", fa: "کاغذ کرافت بازیافتی، چسب کاغذی و به‌جای فوم، یک یادداشت." } },
    ],
    servicesTitle: { en: "The collection", fa: "مجموعه" },
    services: [
      { title: { en: "Kitchen", fa: "آشپزخانه" }, desc: { en: "Boards, knives and tools that improve with use.", fa: "تخته‌ها، چاقوها و ابزارهایی که با استفاده بهتر می‌شوند." }, price: { en: "from $24", fa: "از ۲۴ دلار" } },
      { title: { en: "Home", fa: "خانه" }, desc: { en: "Lighting, ceramics and textiles in seasonal palettes.", fa: "روشنایی، سرامیک و منسوجات با پالت‌های فصلی." }, price: { en: "from $39", fa: "از ۳۹ دلار" } },
      { title: { en: "Care kits", fa: "کیت مراقبت" }, desc: { en: "Oils, waxes and guides to keep everything alive.", fa: "روغن، موم و راهنمایی برای زنده نگه‌داشتن همه‌چیز." }, price: { en: "from $12", fa: "از ۱۲ دلار" } },
    ],
    aboutTitle: { en: "Our promise", fa: "قول ما" },
    aboutBody: {
      en: [
        "We began by restoring a friend's grandmother's table and never stopped. Today we curate makers across four countries and run the repair bench out of the same room.",
        "If a product can't be repaired, we don't sell it. That rule has cost us margin and earned us everything else.",
      ],
      fa: [
        "کار با بازسازی میز مادربزرگِ یک دوست شروع شد و هرگز متوقف نشد. امروز سازنده‌ها را در چهار کشور گزینش می‌کنیم و نیمکت تعمیر هم در همان اتاق است.",
        "اگر محصولی قابل تعمیر نباشد، نمی‌فروشیمش. این قانون حاشیه سود ما را کم کرده و همه‌چیز دیگر را به ما داده است.",
      ],
    },
    stats: [
      { value: "4.9", label: { en: "Store rating", fa: "امتیاز فروشگاه" } },
      { value: "9,800", label: { en: "Repairs done", fa: "تعمیر انجام‌شده" } },
      { value: "24", label: { en: "Workshops", fa: "کارگاه" } },
      { value: "0", label: { en: "Plastic shipped", fa: "پلاستیک ارسالی" } },
    ],
    testimonialsTitle: { en: "Customer notes", fa: "یادداشت مشتری‌ها" },
    testimonials: [
      { quote: { en: "My cutting board from 2019 looks better than the day it arrived. They re-oiled it last month for free.", fa: "تخته گوشت ۲۰۱۹ من از روز اول بهتر شده. ماه گذشته رایگان روغن‌کاری‌اش کردند." }, author: "Marta Silva", role: { en: "Customer since 2019", fa: "مشتری از ۲۰۱۹" } },
      { quote: { en: "Ordered Monday, arrived Wednesday, packaging went straight into the compost.", fa: "دوشنبه سفارش دادم، چهارشنبه رسید، بسته‌بندی مستقیم رفت در کمپوست." }, author: "Tom Beck", role: { en: "First-time buyer", fa: "خریدار تازه" } },
    ],
    faqTitle: { en: "Before you order", fa: "پیش از سفارش" },
    faq: [
      { q: { en: "What's the return window?", fa: "مهلت بازگشت کالا؟" }, a: { en: "60 days, used or unused, free label included.", fa: "۶۰ روز، استفاده‌شده یا نشده، با برچسب ارسال رایگان." } },
      { q: { en: "Do you ship internationally?", fa: "به خارج ارسال می‌کنید؟" }, a: { en: "To 31 countries; duties calculated at checkout.", fa: "به ۳۱ کشور؛ عوارض در پرداخت محاسبه می‌شود." } },
      { q: { en: "How do repairs work?", fa: "تعمیر چطور انجام می‌شود؟" }, a: { en: "Fill the form, mail it in or drop by. Average turnaround: 9 days.", fa: "فرم را پر کنید، پست کنید یا بیایید. میانگین: ۹ روز." } },
    ],
    ctaTitle: { en: "The seasonal drop is live", fa: "انتشار فصلی فعال است" },
    ctaSub: { en: "Forty pieces, made once. When they're gone, they're gone.", fa: "چهل قطعه، یک‌بار ساخته‌شده. تمام شود، تمام است." },
    contactSub: { en: "Orders, repairs and wholesale.", fa: "سفارش، تعمیر و عمده." },
    galleryCaptions: { en: ["Walnut boards", "The repair bench", "Spring ceramics", "Workshop visit", "Packaging day", "New lighting"], fa: ["تخته‌های گردو", "نیمکت تعمیر", "سرامیک بهاری", "بازدید کارگاه", "روز بسته‌بندی", "روشنایی جدید"] },
    pricingTitle: { en: "Collections", fa: "مجموعه‌ها" },
    plans: [
      { name: { en: "Starter set", fa: "ست پایه" }, price: "$89", period: { en: "3 pieces", fa: "۳ قطعه" }, features: { en: ["Board, knife, oil", "Gift wrap", "Repair promise"], fa: ["تخته، چاقو، روغن", "بسته‌بندی هدیه", "قول تعمیر"] } },
      { name: { en: "Kitchen upgrade", fa: "ارتقای آشپزخانه" }, price: "$210", period: { en: "7 pieces", fa: "۷ قطعه" }, features: { en: ["Full prep set", "Care kit included", "Free repairs"], fa: ["ست آماده‌سازی کامل", "کیت مراقبت", "تعمیر رایگان"] } },
      { name: { en: "Whole home", fa: "تمام خانه" }, price: "$480", period: { en: "12 pieces", fa: "۱۲ قطعه" }, features: { en: ["Curated by room", "Priority restock", "Annual service"], fa: ["چیدمان اتاق‌به‌اتاق", "اولویت تأمین", "سرویس سالانه"] } },
    ],
    posts: [
      { title: { en: "Meet the makers: Estrela workshop", fa: "آشنایی با سازندگان: کارگاه استرلا" }, excerpt: { en: "Three brothers, one lathe, forty years of walnut.", fa: "سه برادر، یک خراطی، چهل سال گردو." }, tag: { en: "Makers", fa: "سازندگان" }, date: "2025-04-08" },
      { title: { en: "How to oil a board (properly)", fa: "چطور تخته را روغن بزنیم (درست)" }, excerpt: { en: "The five-minute monthly ritual that doubles a board's life.", fa: "آیین ماهانه‌ی پنج‌دقیقه‌ای که عمر تخته را دو برابر می‌کند." }, tag: { en: "Care", fa: "مراقبت" }, date: "2025-03-17" },
      { title: { en: "2025 repair report", fa: "گزارش تعمیر ۲۰۲۵" }, excerpt: { en: "What broke, what we fixed, and one thing we redesigned instead.", fa: "چه چیزی شکست، چه چیزی تعمیر شد و یک چیز که به‌جای آن بازطراحی کردیم." }, tag: { en: "Repairs", fa: "تعمیرات" }, date: "2025-02-28" },
    ],
  },

  clinic: {
    primary: "#0D9488", secondary: "#34D399", font: "classic",
    tagline: { en: "Modern care, close to home", fa: "درمان مدرن، نزدیک به خانه" },
    heroTitle: { en: "Healthcare that actually listens", fa: "درمانی که واقعا گوش می‌دهد" },
    heroSub: {
      en: "Same-week appointments, unhurried consultations and a team that remembers your name — and your history.",
      fa: "نوبت‌دهی در همان هفته، ویزیت‌های بی‌شتاب و تیمی که نام شما را یادش می‌ماند — و تاریخچه‌تان را هم.",
    },
    heroCta: { en: "Book an appointment", fa: "دریافت نوبت" },
    featuresTitle: { en: "Care, done properly", fa: "مراقبت، درست‌وحسابی" },
    features: [
      { title: { en: "30-minute visits", fa: "ویزیت ۳۰ دقیقه‌ای" }, desc: { en: "Half-hour slots as standard. Questions welcome, rushing forbidden.", fa: "نوبت‌های نیم‌ساعته به‌صورت استاندارد. پرسش آزاد، عجله ممنوع." } },
      { title: { en: "Your full history, one file", fa: "تمام تاریخچه، یک پرونده" }, desc: { en: "Labs, imaging and notes in one timeline you can read too.", fa: "آزمایش، تصویربرداری و یادداشت‌ها در یک خط زمانی که خودتان هم بخوانید." } },
      { title: { en: "Care between visits", fa: "مراقبت بین ویزیت‌ها" }, desc: { en: "Secure messaging with your own care team, answered within hours.", fa: "پیام‌رسان امن با تیم درمان خودتان، پاسخ ظرف چند ساعت." } },
    ],
    servicesTitle: { en: "Departments", fa: "بخش‌ها" },
    services: [
      { title: { en: "Family medicine", fa: "پزشکی خانواده" }, desc: { en: "Annual check-ups, chronic care and everything in between.", fa: "چکاپ سالانه، مراقبت مزمن و هر چیز بین این دو." } },
      { title: { en: "Diagnostics", fa: "تشخیص" }, desc: { en: "On-site labs and imaging with results the same day.", fa: "آزمایشگاه و تصویربرداری در محل، با جواب همان روز." } },
      { title: { en: "Preventive programs", fa: "برنامه‌های پیشگیرانه" }, desc: { en: "Structured screenings for heart, metabolic and bone health.", fa: "غربالگری ساخت‌یافته برای سلامت قلب، متابولیک و استخوان." } },
    ],
    aboutTitle: { en: "About the clinic", fa: "درباره درمانگاه" },
    aboutBody: {
      en: [
        "We opened in 2012 with a simple complaint about healthcare: ten-minute visits and thirty-minute waits. So we inverted the ratio and built the clinic around it.",
        "Nineteen physicians, one shared patient record, and a waiting room that has never had a queue out the door.",
      ],
      fa: [
        "در سال ۲۰۱۲ با یک گلایه‌ی ساده شروع کردیم: ویزیت ده‌دقیقه‌ای و انتظار سی‌دقیقه‌ای. پس نسبت را برعکس کردیم و درمانگاه را دور همان ساختیم.",
        "نوزده پزشک، یک پرونده‌ی مشترک بیمار و اتاق انتظاری که هرگز صف بیرون در نداشته است.",
      ],
    },
    stats: [
      { value: "19", label: { en: "Physicians", fa: "پزشک" } },
      { value: "2 days", label: { en: "Avg. wait for visit", fa: "میانگین انتظار ویزیت" } },
      { value: "4.9", label: { en: "Patient rating", fa: "امتیاز بیماران" } },
      { value: "2012", label: { en: "Serving since", fa: "از سال" } },
    ],
    testimonialsTitle: { en: "Patient voices", fa: "صدای بیماران" },
    testimonials: [
      { quote: { en: "My doctor called me personally to explain a lab result. I've never had that anywhere else.", fa: "پزشکم شخصا زنگ زد تا جواب آزمایش را توضیح دهد. هیچ‌جا چنین تجربه‌ای نداشتم." }, author: "H. Rahimi", role: { en: "Patient since 2018", fa: "بیمار از ۲۰۱۸" } },
      { quote: { en: "Booked Monday morning, seen Tuesday, results Wednesday.", fa: "صبح دوشنبه نوبت گرفتم، سه‌شنبه ویزیت شدم، چهارشنبه جواب آمد." }, author: "C. Andersen", role: { en: "New patient", fa: "بیمار جدید" } },
    ],
    faqTitle: { en: "Practical questions", fa: "پرسش‌های عملی" },
    faq: [
      { q: { en: "Do you accept insurance?", fa: "بیمه را قبول می‌کنید؟" }, a: { en: "We work with all major providers and offer transparent self-pay rates.", fa: "با همه‌ی بیمه‌گرهای اصلی همکاری می‌کنیم و نرخ شفاف پرداخت مستقیم داریم." } },
      { q: { en: "Can I choose my doctor?", fa: "می‌توانم پزشکم را انتخاب کنم؟" }, a: { en: "Yes — and you keep the same team for ongoing care.", fa: "بله — و برای مراقبت مستمر همان تیم را نگه می‌دارید." } },
      { q: { en: "Are evening slots available?", fa: "نوبت عصر هم هست؟" }, a: { en: "Until 8pm on weekdays, Saturday mornings too.", fa: "روزهای کاری تا ساعت ۸ و شنبه‌ها صبح‌ها." } },
    ],
    ctaTitle: { en: "Your first visit", fa: "ویزیت اول شما" },
    ctaSub: { en: "Book online in two minutes. Bring nothing but your questions.", fa: "دو دقیقه‌ای آنلاین نوبت بگیرید. فقط سؤال‌هایتان را بیاورید." },
    contactSub: { en: "Appointments, records and referrals.", fa: "نوبت، پرونده و ارجاع." },
    galleryCaptions: { en: ["Reception", "Consultation room", "On-site lab", "Imaging suite", "Kids' corner", "Quiet garden"], fa: ["پذیرش", "اتاق ویزیت", "آزمایشگاه محل", "سوئیت تصویربرداری", "گوشه کودکان", "باغ آرام"] },
    pricingTitle: { en: "Programs & pricing", fa: "برنامه‌ها و تعرفه‌ها" },
    plans: [
      { name: { en: "Single visit", fa: "ویزیت تکی" }, price: "$60", period: { en: "30 minutes", fa: "۳۰ دقیقه" }, features: { en: ["Full consultation", "Same-day labs", "Written summary"], fa: ["ویزیت کامل", "آزمایش همان روز", "خلاصه‌ی مکتوب"] } },
      { name: { en: "Annual care", fa: "مراقبت سالانه" }, price: "$390", period: { en: "per year", fa: "سالانه" }, features: { en: ["4 visits included", "Messaging access", "Screening plan"], fa: ["۴ ویزیت", "دسترسی پیام‌رسان", "برنامه غربالگری"] } },
      { name: { en: "Family plan", fa: "پلن خانواده" }, price: "$1,100", period: { en: "4 members / year", fa: "۴ عضو / سال" }, features: { en: ["Everything in Annual", "Kids' visits", "Priority slots"], fa: ["همه‌ی خدمات سالانه", "ویزیت کودکان", "اولویت نوبت"] } },
    ],
    posts: [
      { title: { en: "Reading your own lab results", fa: "خواندن جواب آزمایش خودتان" }, excerpt: { en: "A plain-language guide to the numbers that matter most.", fa: "راهنمای ساده برای اعدادی که بیشترین اهمیت را دارند." }, tag: { en: "Health notes", fa: "یادداشت سلامت" }, date: "2025-04-04" },
      { title: { en: "Why 30-minute visits changed outcomes", fa: "چرا ویزیت ۳۰ دقیقه‌ای نتایج را تغییر داد" }, excerpt: { en: "Three years of data from our own practice.", fa: "سه سال داده از مطب خودمان." }, tag: { en: "Clinic", fa: "درمانگاه" }, date: "2025-03-11" },
      { title: { en: "Flu season readiness", fa: "آمادگی فصل آنفلوانزا" }, excerpt: { en: "Vaccine stock, walk-in hours and what to expect.", fa: "موجود واکسن، ساعات بدون نوبت و آنچه انتظار داریم." }, tag: { en: "Announcements", fa: "اطلاعیه‌ها" }, date: "2025-02-18" },
    ],
  },

  education: {
    primary: "#7C3AED", secondary: "#F472B6", font: "modern",
    tagline: { en: "Learn the skills the future demands", fa: "مهارت‌هایی را یاد بگیر که آینده می‌خواهد" },
    heroTitle: { en: "Practical courses, real mentors", fa: "دوره‌های عملی، منتورهای واقعی" },
    heroSub: {
      en: "Cohort-based programs taught by people who do the work daily — with projects you'll show, not just certificates.",
      fa: "دوره‌های گروهی به‌دست افرادی که هر روز این کار را می‌کنند — با پروژه‌هایی که نشان می‌دهید، نه فقط مدرک.",
    },
    heroCta: { en: "Browse programs", fa: "دیدن برنامه‌ها" },
    featuresTitle: { en: "Why students stay", fa: "چرا دانشجوها می‌مانند" },
    features: [
      { title: { en: "Cohorts, not videos", fa: "گروه، نه ویدیو" }, desc: { en: "Live sessions, fixed schedules and classmates who notice when you disappear.", fa: "جلسات زنده، زمان‌بندی ثابت و هم‌دوره‌ای‌هایی که غیبتتان را می‌بینند." } },
      { title: { en: "Mentors who ship", fa: "منتورهایی که اثر منتشر می‌کنند" }, desc: { en: "Every instructor works in the field they teach. No career lecturers.", fa: "هر استاد در همان حوزه‌ای تدریس می‌کند که کار می‌کند. بدون مدرسِ فقط‌تدریس." } },
      { title: { en: "Portfolio over diploma", fa: "پورتفولیو به‌جای دیپلم" }, desc: { en: "Graduate with four reviewed projects employers can open and judge.", fa: "با چهار پروژه‌ی بازبینی‌شده فارغ‌تحصیل شوید که کارفرما بتواند باز کند و قضاوت کند." } },
    ],
    servicesTitle: { en: "Programs", fa: "برنامه‌ها" },
    services: [
      { title: { en: "Data foundations", fa: "مبانی داده" }, desc: { en: "Eight weeks from spreadsheets to dashboards.", fa: "هشت هفته از اکسل تا داشبورد." }, price: { en: "$480", fa: "۴۸۰ دلار" } },
      { title: { en: "Product design", fa: "طراحی محصول" }, desc: { en: "Ten weeks of interface work with weekly critiques.", fa: "ده هفته کار رابط با نقد هفتگی." }, price: { en: "$720", fa: "۷۲۰ دلار" } },
      { title: { en: "Backend engineering", fa: "مهندسی بک‌اند" }, desc: { en: "Twelve weeks building and shipping a real API.", fa: "دوازده هفته ساختن و منتشرکردن یک API واقعی." }, price: { en: "$960", fa: "۹۶۰ دلار" } },
    ],
    aboutTitle: { en: "About the school", fa: "درباره آموزشگاه" },
    aboutBody: {
      en: [
        "We started in 2019 teaching fourteen friends in a borrowed classroom. The promise hasn't changed: teach only what employers ask for, and let students judge us by what they can now build.",
        "Sixty cohorts later, 2,800 graduates and a hiring network of 180 companies.",
      ],
      fa: [
        "در سال ۲۰۱۹ با آموزش چهارده دوست در کلاسی قرضی شروع کردیم. قول همان است: فقط چیزی را درس بده که کارفرماها می‌خواهند و بگذار دانشجوها با چیزی که حالا می‌سازند قضاوتمان کنند.",
        "شصت دوره بعد، ۲,۸۰۰ فارغ‌تحصیل و شبکه‌ی استخدامی ۱۸۰ شرکت.",
      ],
    },
    stats: [
      { value: "2,800+", label: { en: "Graduates", fa: "فارغ‌تحصیل" } },
      { value: "87%", label: { en: "Hired in 6 months", fa: "استخدام در ۶ ماه" } },
      { value: "180", label: { en: "Hiring partners", fa: "شرکت همکار" } },
      { value: "60", label: { en: "Cohorts run", fa: "دوره برگزارشده" } },
    ],
    testimonialsTitle: { en: "Graduate stories", fa: "روایت فارغ‌تحصیلان" },
    testimonials: [
      { quote: { en: "The weekly critique hurt my ego for six weeks and then got me hired. Fair trade.", fa: "نقد هفتگی شش هفته غرورم را خرد کرد و بعد من را استخدام کرد. معامله‌ی منصفانه‌ای بود." }, author: "D. Okafor", role: { en: "Product designer", fa: "طراح محصول" } },
      { quote: { en: "I'd tried three video courses before. The cohort is what made it stick.", fa: "قبلش سه دوره‌ی ویدیویی را امتحان کرده بودم. گروه بود که ماندگارش کرد." }, author: "M. Haddad", role: { en: "Backend engineer", fa: "مهندس بک‌اند" } },
    ],
    faqTitle: { en: "Admissions", fa: "پذیرش" },
    faq: [
      { q: { en: "Do I need experience?", fa: "تجربه لازم است؟" }, a: { en: "Foundations courses assume zero. Advanced cohorts have a short task-based application.", fa: "دوره‌های مقدماتی از صفر شروع می‌کنند. دوره‌های پیشرفته آزمون کوتاه عملی دارند." } },
      { q: { en: "Are there scholarships?", fa: "بورس دارید؟" }, a: { en: "Ten full scholarships per cohort, awarded on motivation not pedigree.", fa: "هر دوره ده بورس کامل، بر اساس انگیزه نه رزومه‌ی قشنگ." } },
      { q: { en: "What if I fall behind?", fa: "اگر عقب بیفتم؟" }, a: { en: "One free cohort repeat, no questions asked.", fa: "یک بار تکرار رایگان دوره، بدون هیچ سؤالی." } },
    ],
    ctaTitle: { en: "Next cohort starts soon", fa: "دوره‌ی بعدی به‌زودی شروع می‌شود" },
    ctaSub: { en: "Applications close in two weeks. Seats are capped at twenty-four.", fa: "مهلت ثبت‌نام دو هفته دیگر تمام می‌شود. ظرفیت فقط ۲۴ نفر است." },
    contactSub: { en: "Admissions, partnerships and corporate training.", fa: "پذیرش، همکاری و آموزش سازمانی." },
    galleryCaptions: { en: ["Live critique", "Demo day", "Study room", "Mentor office hours", "Project showcase", "Graduation"], fa: ["نقد زنده", "روز دمو", "اتاق مطالعه", "ساعات منتور", "نمایش پروژه", "فارغ‌تحصیلی"] },
    pricingTitle: { en: "Tuition", fa: "شهریه" },
    plans: [
      { name: { en: "Foundations", fa: "مقدماتی" }, price: "$480", period: { en: "8 weeks", fa: "۸ هفته" }, features: { en: ["Live sessions ×2/week", "2 graded projects", "Community access"], fa: ["۲ جلسه زنده در هفته", "۲ پروژه نمره‌دار", "دسترسی انجمن"] } },
      { name: { en: "Career track", fa: "مسیر شغلی" }, price: "$960", period: { en: "12 weeks", fa: "۱۲ هفته" }, features: { en: ["1:1 mentor", "4 portfolio projects", "Career support"], fa: ["منتور اختصاصی", "۴ پروژه پورتفولیو", "پشتیبانی شغلی"] } },
      { name: { en: "Corporate", fa: "سازمانی" }, price: "Custom", period: { en: "team of 10+", fa: "تیم ۱۰+ نفر" }, features: { en: ["Private cohort", "Custom curriculum", "Manager reports"], fa: ["دوره خصوصی", "سرفصل دلخواه", "گزارش به مدیران"] } },
    ],
    posts: [
      { title: { en: "Demo day #60: what our grads shipped", fa: "روز دموی شصتم: فارغ‌تحصیلان چه ساختند" }, excerpt: { en: "Twenty-four projects, three hires on the spot, one acquisition talk.", fa: "بیست‌وچهار پروژه، سه استخدام همان‌جا و یک مذاکره خرید." }, tag: { en: "Campus", fa: "دانشکده" }, date: "2025-04-10" },
      { title: { en: "Why we killed the recorded course", fa: "چرا دوره‌ی ضبط‌شده را کنار گذاشتیم" }, excerpt: { en: "Completion rates told us everything we needed to know.", fa: "نرخ اتمام همه‌چیز را به ما گفت." }, tag: { en: "Pedagogy", fa: "آموزش" }, date: "2025-03-08" },
      { title: { en: "Hiring partner survey 2025", fa: "نظرسنجی شرکت‌های همکار ۲۰۲۵" }, excerpt: { en: "What employers actually screen for now.", fa: "کارفرماها الان واقعا به چه چیزی نگاه می‌کنند." }, tag: { en: "Careers", fa: "شغل" }, date: "2025-02-14" },
    ],
  },

  gym: {
    primary: "#DC2626", secondary: "#F59E0B", font: "modern",
    tagline: { en: "Train louder than doubt", fa: "بلندتر از تردید تمرین کن" },
    heroTitle: { en: "Stronger every single week", fa: "هر هفته قوی‌تر از قبل" },
    heroSub: {
      en: "Coached strength training in small groups. Programs periodized, progress measured, egos parked at the door.",
      fa: "تمرین قدرتی با مربی در گروه‌های کوچک. برنامه دوره‌بندی‌شده، پیشرفت اندازه‌گیری‌شده و غرورها پشت در پارک می‌شوند.",
    },
    heroCta: { en: "Claim a free session", fa: "یک جلسه رایگان بگیر" },
    featuresTitle: { en: "The method", fa: "روش ما" },
    features: [
      { title: { en: "Coached, always", fa: "همیشه با مربی" }, desc: { en: "Max eight members per coach, every rep watched and corrected.", fa: "حداکثر هشت عضو برای هر مربی، هر تکرار دیده و اصلاح می‌شود." } },
      { title: { en: "Numbers over vibes", fa: "عدد، نه حال‌وهوا" }, desc: { en: "Every lift logged. Every four weeks, a tested max. Progress you can graph.", fa: "هر حرکت ثبت می‌شود. هر چهار هفته یک رکورد تست. پیشرفتی که می‌توان نمودارش کرد." } },
      { title: { en: "Recovery included", fa: "ریکاوری هم هست" }, desc: { en: "Mobility classes, sleep coaching and a sauna that argues for rest days.", fa: "کلاس‌های تحرک، مربی خواب و سونایی که به نفع روزهای استراحت است." } },
    ],
    servicesTitle: { en: "Training options", fa: "گزینه‌های تمرین" },
    services: [
      { title: { en: "Group strength", fa: "قدرتی گروهی" }, desc: { en: "Three coached sessions a week, periodized in 8-week blocks.", fa: "سه جلسه با مربی در هفته، دوره‌بندی‌شده در بلاک‌های ۸ هفته‌ای." }, price: { en: "$89/mo", fa: "۸۹ دلار در ماه" } },
      { title: { en: "Personal coaching", fa: "مربی شخصی" }, desc: { en: "One-to-one programming for competition or comeback.", fa: "برنامه یک‌به‌یک برای مسابقه یا بازگشت." }, price: { en: "$45/session", fa: "۴۵ دلار هر جلسه" } },
      { title: { en: "Foundation course", fa: "دوره پایه" }, desc: { en: "Four sessions teaching every barbell movement from zero.", fa: "چهار جلسه آموزش همه حرکات هالتر از صفر." }, price: { en: "$99", fa: "۹۹ دلار" } },
    ],
    aboutTitle: { en: "The gym", fa: "باشگاه" },
    aboutBody: {
      en: [
        "No mirrors facing the squat racks, no contracts, no juice bar selling back the calories you just burned. Just chalk, good bars and coaches who count your warm-up sets too.",
        "Founded by two powerlifters who were tired of gyms designed for selfies.",
      ],
      fa: [
        "جلوی دکل اسکوات آینه نیست، قرارداد هم نیست و آبمیوه‌فروشی‌ای هم نیست که کالری‌ای که سوزاندید را دوباره بفروشد. فقط گچ، هالتر خوب و مربی‌هایی که ست‌های گرم‌کردنتان را هم می‌شمارند.",
        "دو پاورلیفتر خسته از باشگاه‌های سلفی‌محور آن را ساختند.",
      ],
    },
    stats: [
      { value: "480+", label: { en: "Members", fa: "عضو" } },
      { value: "8:1", label: { en: "Member-coach ratio", fa: "نسبت عضو به مربی" } },
      { value: "14", label: { en: "Coaches", fa: "مربی" } },
      { value: "6am", label: { en: "We open", fa: "ساعت باز شدن" } },
    ],
    testimonialsTitle: { en: "Member wins", fa: "برد اعضا" },
    testimonials: [
      { quote: { en: "First pull-up at 44. My coach cried more than I did.", fa: "اولین بارفیکس در ۴۴ سالگی. مربی‌ام بیشتر از من گریه کرد." }, author: "S. Majidi", role: { en: "Member, 2 years", fa: "عضو، ۲ سال" } },
      { quote: { en: "Added 60kg to my deadlift in a year. The logging culture here is everything.", fa: "در یک سال ۶۰ کیلو به ددلیفت اضافه کردم. فرهنگ ثبت‌کردن اینجا همه‌چیز است." }, author: "J. Park", role: { en: "Competitor", fa: "مسابقه‌دهنده" } },
    ],
    faqTitle: { en: "Before you visit", fa: "پیش از آمدن" },
    faq: [
      { q: { en: "I've never lifted. Can I join?", fa: "هرگز وزنه نزده‌ام. می‌توانم بیایم؟" }, a: { en: "The foundation course exists exactly for you. Half our members started from zero.", fa: "دوره پایه دقیقا برای توست. نیمی از اعضای ما از صفر شروع کردند." } },
      { q: { en: "Are there contracts?", fa: "قرارداد هست؟" }, a: { en: "Month to month, cancel anytime, no exit fee.", fa: "ماه‌به‌ماه، هر وقت خواستی لغو کن، بدون جریمه." } },
      { q: { en: "What are peak hours?", fa: "ساعات شلوغ کیست؟" }, a: { en: "6–8am and 5–8pm. Off-peak pricing exists for the brave.", fa: "۶ تا ۸ صبح و ۵ تا ۸ عصر. تعرفه کم‌شلوغ برای ریسک‌پذیرها هست." } },
    ],
    ctaTitle: { en: "Your first session is free", fa: "جلسه اول مهمان ما" },
    ctaSub: { en: "Movement screen, coached session, honest plan. No sales pitch afterwards.", fa: "ارزیابی حرکتی، جلسه با مربی و برنامه‌ی صادقانه. بعدش هم تبلیغ فروش نداریم." },
    contactSub: { en: "Membership, training and partnerships.", fa: "عضویت، تمرین و همکاری." },
    galleryCaptions: { en: ["Squat city", "Chalk clouds", "Meet day", "Mobility class", "New platforms", "Sauna nights"], fa: ["شهر اسکوات", "ابرهای گچ", "روز مسابقه", "کلاس تحرک", "پلتفرم‌های جدید", "شب‌های سونا"] },
    pricingTitle: { en: "Memberships", fa: "عضویت‌ها" },
    plans: [
      { name: { en: "Off-peak", fa: "کم‌شلوغ" }, price: "$59", period: { en: "per month", fa: "ماهانه" }, features: { en: ["10am–4pm access", "2 coached sessions", "Open gym"], fa: ["دسترسی ۱۰ تا ۱۶", "۲ جلسه با مربی", "باشگاه آزاد"] } },
      { name: { en: "Unlimited", fa: "نامحدود" }, price: "$89", period: { en: "per month", fa: "ماهانه" }, features: { en: ["All hours", "3 coached sessions", "Sauna + mobility"], fa: ["همه ساعات", "۳ جلسه با مربی", "سونا و تحرک"] } },
      { name: { en: "Athlete", fa: "ورزشکار" }, price: "$159", period: { en: "per month", fa: "ماهانه" }, features: { en: ["Personal programming", "Weekly check-ins", "Competition prep"], fa: ["برنامه شخصی", "چکاپ هفتگی", "آماده‌سازی مسابقه"] } },
    ],
    posts: [
      { title: { en: "Programming block 12 explained", fa: "توضیح بلاک برنامه‌ی دوازدهم" }, excerpt: { en: "Why we're adding tempo work and dropping one accessory.", fa: "چرا کار تمپو اضافه کردیم و یک حرکت تکمیلی را حذف کردیم." }, tag: { en: "Programming", fa: "برنامه‌ریزی" }, date: "2025-04-03" },
      { title: { en: "Member milestone board — April", fa: "تابلوی رکوردهای اعضا — فروردین" }, excerpt: { en: "Nineteen PRs, two first pull-ups, one 300kg total.", fa: "نوزده رکورد، دو بارفیکس اول و یک مجموع ۳۰۰ کیلو." }, tag: { en: "Community", fa: "جامعه" }, date: "2025-03-30" },
      { title: { en: "Sleep is a training variable", fa: "خواب یک متغیر تمرینی است" }, excerpt: { en: "What we learned coaching 40 members' bedtimes.", fa: "از مربی‌گری ساعت خواب ۴۰ عضو چه آموختیم." }, tag: { en: "Recovery", fa: "ریکاوری" }, date: "2025-02-25" },
    ],
  },

  "real-estate": {
    primary: "#0F766E", secondary: "#FACC15", font: "elegant",
    tagline: { en: "Homes matched to the way you live", fa: "خانه‌هایی هم‌اندازه با شیوه زندگی شما" },
    heroTitle: { en: "Find the address you'll never want to leave", fa: "آدرسی را پیدا کن که دل کندنش نداری" },
    heroSub: {
      en: "Boutique agency for the city's character districts. Forty listings, zero pressure, one honest conversation.",
      fa: "آژانس بوتیک برای محله‌های اصیل شهر. چهل ملک، صفر فشار و یک گفت‌وگوی صادقانه.",
    },
    heroCta: { en: "Browse listings", fa: "دیدن ملک‌ها" },
    featuresTitle: { en: "The agency difference", fa: "تفاوت ما" },
    features: [
      { title: { en: "Capped listings", fa: "فهرست محدود" }, desc: { en: "Forty homes maximum. Every one photographed, inspected and priced honestly.", fa: "حداکثر چهل خانه. هر کدام عکاسی‌شده، بازرسی‌شده و صادقانه قیمت‌گذاری‌شده." } },
      { title: { en: "Buyer-side honesty", fa: "صداقت در سمت خریدار" }, desc: { en: "We will tell you when a house is wrong for you. It saves years.", fa: "وقتی خانه‌ای مناسب شما نیست، می‌گوییم. این کار سال‌ها زندگی را نجات می‌دهد." } },
      { title: { en: "After-move support", fa: "پشتیبانی پس از نقل‌مکان" }, desc: { en: "Contractors, permits and the paperwork nobody warns you about.", fa: "پیمانکار، مجوز و کاغذبازی‌ای که هیچ‌کس درباره‌اش هشدار نمی‌دهد." } },
    ],
    servicesTitle: { en: "Services", fa: "خدمات" },
    services: [
      { title: { en: "Buyer representation", fa: "نمایندگی خریدار" }, desc: { en: "Search, negotiation and closing — with a fixed fee you see upfront.", fa: "جستجو، مذاکره و بستن معامله — با دستمزد ثابت که از ابتدا می‌بینید." } },
      { title: { en: "Seller marketing", fa: "بازاریابی فروش" }, desc: { en: "Styling, photography and a launch plan that creates competition.", fa: "چیدمان، عکاسی و برنامه‌ی عرضه‌ای که رقابت می‌سازد." } },
      { title: { en: "Rental management", fa: "مدیریت اجاره" }, desc: { en: "Tenant screening, maintenance and accounting for owners.", fa: "بررسی مستأجر، تعمیرات و حسابداری برای مالکان." } },
    ],
    aboutTitle: { en: "About the agency", fa: "درباره آژانس" },
    aboutBody: {
      en: [
        "Six agents, one neighborhood focus, and a rule against representing both sides of the same deal. We'd rather sell fewer homes than explain more conflicts.",
        "Established 2015. Average days on market: eleven. Average client rating: 4.9.",
      ],
      fa: [
        "شش مشاور، تمرکز بر یک محله و قانونی مبنی بر نمایندگی هر دو طرف یک معامله. ترجیح می‌دهیم خانه‌ی کمتری بفروشیم تا تعارض کمتری توضیح دهیم.",
        "تأسیس ۲۰۱۵. میانگین روزهای ماندن در بازار: یازده. میانگین امتیاز مشتری: ۴.۹.",
      ],
    },
    stats: [
      { value: "11", label: { en: "Avg. days on market", fa: "میانگین روز در بازار" } },
      { value: "98%", label: { en: "List-to-sale price", fa: "نسبت قیمت فروش" } },
      { value: "6", label: { en: "Agents", fa: "مشاور" } },
      { value: "2015", label: { en: "Founded", fa: "سال تأسیس" } },
    ],
    testimonialsTitle: { en: "Client stories", fa: "روایت مشتری‌ها" },
    testimonials: [
      { quote: { en: "They talked us out of a house we loved and into one we love more. That's the whole review.", fa: "ما را از خانه‌ای که دوست داشتیم منصرف کردند و به خانه‌ای بردند که بیشتر دوستش داریم. کل نقد همین است." }, author: "The Amiri family", role: { en: "Buyers", fa: "خریدار" } },
      { quote: { en: "Sold in nine days, four offers, over asking. And they fixed the garden gate before the photos.", fa: "در نه روز فروختیم، چهار پیشنهاد، بالاتر از قیمت خواسته. و قبل از عکاسی درِ باغ را هم تعمیر کردند." }, author: "L. Petrova", role: { en: "Seller", fa: "فروشنده" } },
    ],
    faqTitle: { en: "Common questions", fa: "پرسش‌های رایج" },
    faq: [
      { q: { en: "What's your commission?", fa: "کمیسیون شما چقدر است؟" }, a: { en: "2% seller side, flat fee for buyers. No hidden referral kickbacks.", fa: "۲٪ سمت فروشنده، دستمزد ثابت خریدار. بدون پاداش پنهان ارجاع." } },
      { q: { en: "Do you handle rentals?", fa: "اجاره هم انجام می‌دهید؟" }, a: { en: "A small managed portfolio of 60 units for long-term owners.", fa: "سبد کوچکی از ۶۰ واحد برای مالکان بلندمدت." } },
      { q: { en: "Can you help with financing?", fa: "برای تأمین مالی کمک می‌کنید؟" }, a: { en: "We introduce three independent brokers and step back entirely.", fa: "سه مشاور وام مستقل معرفی می‌کنیم و کاملا کنار می‌ایستیم." } },
    ],
    ctaTitle: { en: "Thinking of moving this year?", fa: "فکر تغییر خانه در این سال را داری؟" },
    ctaSub: { en: "A free, no-obligation valuation — and a candid market read.", fa: "ارزیابی رایگان بدون تعهد — و خوانشی صادقانه از بازار." },
    contactSub: { en: "Viewings, valuations and advice.", fa: "بازدید، ارزیابی و مشاوره." },
    galleryCaptions: { en: ["Garden flat", "Heritage townhouse", "Loft with light", "Courtyard home", "Corner retail", "Hillside view"], fa: ["سوییت باغ‌دار", "خانه‌ی تاریخی", "لوفتی با نور", "خانه حیاط‌دار", "مغازه گوشه", "منظره‌ی تپه"] },
    pricingTitle: { en: "Fees", fa: "دستمزدها" },
    plans: [
      { name: { en: "Buyer representation", fa: "نمایندگی خریدار" }, price: "$3,500", period: { en: "flat fee", fa: "دستمزد ثابت" }, features: { en: ["Unlimited viewings", "Negotiation", "Closing support"], fa: ["بازدید نامحدود", "مذاکره", "پشتیبانی معامله"] } },
      { name: { en: "Seller package", fa: "بسته فروش" }, price: "2%", period: { en: "of sale price", fa: "از قیمت فروش" }, features: { en: ["Styling & photos", "Launch campaign", "Open houses"], fa: ["چیدمان و عکاسی", "کمپین عرضه", "بازدیدهای حضوری"] } },
      { name: { en: "Rental management", fa: "مدیریت اجاره" }, price: "$49", period: { en: "per month / unit", fa: "ماهانه / واحد" }, features: { en: ["Tenant screening", "Maintenance", "Owner reporting"], fa: ["بررسی مستأجر", "تعمیرات", "گزارش مالک"] } },
    ],
    posts: [
      { title: { en: "Spring market note: three signals", fa: "یادداشت بازار بهار: سه نشانه" }, excerpt: { en: "Inventory, days-on-market and the interest-rate shadow.", fa: "عرضه، روزهای فروش و سایه نرخ بهره." }, tag: { en: "Market", fa: "بازار" }, date: "2025-04-07" },
      { title: { en: "What a home inspection actually finds", fa: "بازرسی خانه واقعا چه چیزی پیدا می‌کند" }, excerpt: { en: "Twelve months of reports, summarized for buyers.", fa: "دوازده ماه گزارش، خلاصه برای خریداران." }, tag: { en: "Guides", fa: "راهنما" }, date: "2025-03-16" },
      { title: { en: "Neighborhood focus: Old Mill", fa: "معرفی محله: آسیاب قدیمی" }, excerpt: { en: "Prices, schools, commutes and the bakery that seals it.", fa: "قیمت‌ها، مدرسه‌ها، رفت‌وآمد و نانوایی‌ای که تاسش را می‌زند." }, tag: { en: "Neighborhoods", fa: "محله‌ها" }, date: "2025-02-20" },
    ],
  },

  blog: {
    primary: "#E11D48", secondary: "#8B5CF6", font: "modern",
    tagline: { en: "Notes on craft, code and creative work", fa: "یادداشت‌هایی درباره مهارت، کد و کار خلاق" },
    heroTitle: { en: "Ideas worth a slow read", fa: "ایده‌هایی که ارزش خواندنِ آرام دارند" },
    heroSub: {
      en: "Long-form essays published when they're ready, not when the calendar says so. No sponsorships, no hot takes.",
      fa: "جستارهای بلند که وقتی آماده شدند منتشر می‌شوند، نه وقتی تقویم می‌گوید. بدون حمایت مالی، بدون طنزهای داغ‌داغی.",
    },
    heroCta: { en: "Start reading", fa: "شروع خواندن" },
    featuresTitle: { en: "What you'll find", fa: "چه چیزی پیدا می‌کنید" },
    features: [
      { title: { en: "Deep dives", fa: "کاوش‌های عمیق" }, desc: { en: "Three-thousand-word pieces with sources, failures and numbers included.", fa: "مقالات سه‌هزارکلمه‌ای با منابع، شکست‌ها و اعداد، بدون سانسور." } },
      { title: { en: "Working notes", fa: "یادداشت‌های کاری" }, desc: { en: "Short logs from real projects — what worked, what got deleted.", fa: "یادداشت‌های کوتاه از پروژه‌های واقعی — چه جواب داد، چه پاک شد." } },
      { title: { en: "Reader letters", fa: "نامه‌های خوانندگان" }, desc: { en: "A monthly reply to the best question in the inbox.", fa: "ماهی یک‌بار پاسخ به بهترین پرسش صندوق ایمیل." } },
    ],
    servicesTitle: { en: "Series", fa: "سری‌ها" },
    services: [
      { title: { en: "The craft series", fa: "سری مهارت" }, desc: { en: "On the invisible decisions behind good work.", fa: "درباره تصمیم‌های نامرئی پشت کار خوب." } },
      { title: { en: "Tools I actually use", fa: "ابزارهایی که واقعا استفاده می‌کنم" }, desc: { en: "No affiliate links. Ever.", fa: "بدون لینک همکاری در فروش. هرگز." } },
      { title: { en: "Letters to my past self", fa: "نامه‌هایی به منِ گذشته" }, desc: { en: "Career advice I wish had arrived earlier.", fa: "مشاوره شغلی‌ای که ای کاش زودتر می‌رسید." } },
    ],
    aboutTitle: { en: "About the author", fa: "درباره نویسنده" },
    aboutBody: {
      en: [
        "I've worked as an engineer, a designer and — briefly, disastrously — a manager. This blog is where I process what happened, in public.",
        "Written from a small desk, published with a small audience in mind. If one essay saves you a month, it worked.",
      ],
      fa: [
        "مهندس بوده‌ام، طراح بوده‌ام و — کوتاه و فاجعه‌بار — مدیر. این وبلاگ جایی است که اتفاقات را در ملأعام هضم می‌کنم.",
        "از یک میز کوچک نوشته می‌شود و برای مخاطبی کوچک منتشر می‌شود. اگر یک مقاله یک ماه از عمرتان را نجات دهد، کارش را کرده است.",
      ],
    },
    stats: [
      { value: "120+", label: { en: "Essays", fa: "جستار" } },
      { value: "9,400", label: { en: "Subscribers", fa: "مشترک" } },
      { value: "0", label: { en: "Sponsored posts", fa: "پست تبلیغاتی" } },
      { value: "2017", label: { en: "Writing since", fa: "نوشتن از" } },
    ],
    testimonialsTitle: { en: "Reader mail", fa: "نامه خوانندگان" },
    testimonials: [
      { quote: { en: "Your piece on pricing freelance work is the only one I've re-read every year since.", fa: "مقاله‌ات درباره قیمت‌گذاری کار فریلنس تنها متنی است که هر سال دوباره می‌خوانم." }, author: "A reader in Oslo", role: { en: "Subscriber", fa: "مشترک" } },
      { quote: { en: "I forwarded the 'delete your side project' essay to my whole team. Arguments ensued. Worth it.", fa: "جستار «پروژه‌ی کنارت را پاک کن» را برای کل تیم فرستادم. بحث‌هایی در گرفت. ارزشش را داشت." }, author: "A team lead in Berlin", role: { en: "Subscriber", fa: "مشترک" } },
    ],
    faqTitle: { en: "About the blog", fa: "درباره وبلاگ" },
    faq: [
      { q: { en: "How often do you publish?", fa: "هر چند وقت منتشر می‌کنید؟" }, a: { en: "When it's ready — roughly monthly, sometimes three times.", fa: "وقتی آماده شد — حدودا ماهانه، بعضی ماه‌ها سه‌بار." } },
      { q: { en: "Can I republish or translate?", fa: "بازنشر یا ترجمه ممکن است؟" }, a: { en: "Translations welcome with a link back. Republishing whole posts, please ask.", fa: "ترجمه با لینک بازگشت خوش‌آمد است. بازنشر کامل، لطفا بپرسید." } },
      { q: { en: "Do you accept guest posts?", fa: "پست مهمان می‌پذیرید؟" }, a: { en: "Rarely, and only from people who have built the thing they write about.", fa: "به‌ندرت، و فقط از کسانی که چیزی را که درباره‌اش می‌نویسند ساخته باشند." } },
    ],
    ctaTitle: { en: "Get the next essay", fa: "جستار بعدی را دریافت کن" },
    ctaSub: { en: "One email per essay. Unsubscribe survives one click.", fa: "هر جستار یک ایمیل. لغو اشتراک با یک کلیک." },
    contactSub: { en: "Letters, corrections and kind arguments.", fa: "نامه، اصلاحیه و بحث‌های مهربان." },
    galleryCaptions: { en: ["Desk setup", "Notebooks", "The archive", "Reading stack", "Draft drawer", "Morning pages"], fa: ["میز کار", "دفترچه‌ها", "آرشیو", "کتاب‌های در صف", "کشوی پیش‌نویس", "صفحات صبحگاهی"] },
    pricingTitle: { en: "Support the blog", fa: "حمایت از وبلاگ" },
    plans: [
      { name: { en: "Reader", fa: "خواننده" }, price: "$0", period: { en: "free", fa: "رایگان" }, features: { en: ["All essays", "Monthly letter", "Comment access"], fa: ["همه جستارها", "نامه ماهانه", "دسترسی به نظرات"] } },
      { name: { en: "Supporter", fa: "حامی" }, price: "$5", period: { en: "per month", fa: "ماهانه" }, features: { en: ["Early drafts", "Bonus notes", "Name on the wall"], fa: ["پیش‌نویس‌ها", "یادداشت‌های ویژه", "نام روی دیوار"] } },
      { name: { en: "Patron", fa: "سپرسالگر" }, price: "$15", period: { en: "per month", fa: "ماهانه" }, features: { en: ["Everything above", "Annual print zine", "Ask-me-anything threads"], fa: ["همه موارد بالا", "زین سالانه چاپی", "ترد پرسش و پاسخ"] } },
    ],
    posts: [
      { title: { en: "The tools stayed, the habits changed", fa: "ابزارها ماندند، عادت‌ها عوض شدند" }, excerpt: { en: "A year of logging every work session, and what actually moved output.", fa: "یک سال ثبت هر نشست کاری و اینکه واقعا چه چیزی خروجی را جابه‌جا کرد." }, tag: { en: "Craft", fa: "مهارت" }, date: "2025-04-05" },
      { title: { en: "On deleting your side project", fa: "درباره پاک‌کردن پروژه کنارت" }, excerpt: { en: "Two years, four thousand users and why I shut it down anyway.", fa: "دو سال، چهار هزار کاربر و اینکه چرا به‌هرحال خاموشش کردم." }, tag: { en: "Essays", fa: "جستار" }, date: "2025-03-22" },
      { title: { en: "Pricing freelance work, five years later", fa: "قیمت‌گذاری کار فریلنس، پنج سال بعد" }, excerpt: { en: "The 2020 essay was wrong about three things. Corrections inside.", fa: "مقاله ۲۰۲۰ در سه چیز اشتباه بود. اصلاحیه داخل." }, tag: { en: "Career", fa: "شغل" }, date: "2025-02-16" },
    ],
  },

  other: {
    primary: "#6366F1", secondary: "#22D3EE", font: "modern",
    tagline: { en: "Built for what comes next", fa: "ساخته‌شده برای آنچه بعد می‌آید" },
    heroTitle: { en: "Welcome to something new", fa: "به چیز تازه‌ای خوش آمدید" },
    heroSub: {
      en: "A small team doing focused work, explained plainly on this very page. Have a look around.",
      fa: "تیمی کوچک با کاری متمرکز که درست در همین صفحه ساده توضیحش داده‌ایم. نگاهی بیندازید.",
    },
    heroCta: { en: "Learn more", fa: "بیشتر بدانید" },
    featuresTitle: { en: "What we offer", fa: "چه ارائه می‌دهیم" },
    features: [
      { title: { en: "Focused expertise", fa: "تخصص متمرکز" }, desc: { en: "We do a few things and do them properly — depth beats breadth here.", fa: "کارهای کمی انجام می‌دهیم و درست انجام می‌دهیم — اینجا عمق بر گستره می‌چربد." } },
      { title: { en: "Clear communication", fa: "ارتباط شفاف" }, desc: { en: "Plain language, honest timelines and answers within a day.", fa: "زبان ساده، زمان‌بندی صادقانه و پاسخ ظرف یک روز." } },
      { title: { en: "Fair, visible pricing", fa: "قیمت منصفانه و شفاف" }, desc: { en: "Everything is published. No surprise invoices, ever.", fa: "همه‌چیز منتشر شده است. فاکتور غافلگیرکننده، هرگز." } },
    ],
    servicesTitle: { en: "Services", fa: "خدمات" },
    services: [
      { title: { en: "Consultation", fa: "مشاوره" }, desc: { en: "A working session that ends with a plan, not a proposal.", fa: "یک نشست کاری که با برنامه تمام می‌شود، نه با پیشنهاد قیمت." }, price: { en: "$120", fa: "۱۲۰ دلار" } },
      { title: { en: "Full engagement", fa: "همکاری کامل" }, desc: { en: "End-to-end work with weekly updates you can actually read.", fa: "کار سرتاسری با گزارش‌های هفتگی که واقعا خواندنی‌اند." } },
      { title: { en: "Ongoing support", fa: "پشتیبانی مستمر" }, desc: { en: "A retained pair of hands for whatever comes next.", fa: "دو دستِ همیشگی برای هر چه بعد می‌آید." } },
    ],
    aboutTitle: { en: "About us", fa: "درباره ما" },
    aboutBody: {
      en: [
        "We are a small team that believes good work speaks quietly and referrals travel far. This site is deliberately simple so the substance isn't drowned in chrome.",
        "Founded by people who left bigger setups to do fewer things better.",
      ],
      fa: [
        "تیمی کوچک هستیم که باور دارد کار خوب آرام حرف می‌زند و توصیه‌ها دور می‌شوند. این سایت عمدا ساده است تا محتوا در تزئینات غرق نشود.",
        "ساخته‌شده به‌دست افرادی که از مجموعه‌های بزرگ‌تر بیرون آمدند تا کارهای کمتر را بهتر انجام دهند.",
      ],
    },
    stats: [
      { value: "50+", label: { en: "Projects", fa: "پروژه" } },
      { value: "5 yrs", label: { en: "Experience", fa: "سال تجربه" } },
      { value: "4.9", label: { en: "Client rating", fa: "امتیاز مشتری" } },
      { value: "24h", label: { en: "Response time", fa: "زمان پاسخ" } },
    ],
    testimonialsTitle: { en: "Kind words", fa: "سخنان محبت‌آمیز" },
    testimonials: [
      { quote: { en: "Clear, fast and exactly what was promised. We've sent three friends.", fa: "شفاف، سریع و دقیقا همان که قول داده بود. سه دوست هم معرفی کردیم." }, author: "R. Ahmadi", role: { en: "Client", fa: "مشتری" } },
      { quote: { en: "The only vendor whose invoices I've never once had to question.", fa: "تنها همکاری که حتی یک‌بار هم مجبور به پرسیدن درباره فاکتورش نشدم." }, author: "S. Novak", role: { en: "Operations lead", fa: "مدیر عملیات" } },
    ],
    faqTitle: { en: "FAQ", fa: "پرسش‌های متداول" },
    faq: [
      { q: { en: "How do we start?", fa: "چطور شروع کنیم؟" }, a: { en: "Send a short note about your need. We reply within a day with honest options.", fa: "یک یادداشت کوتاه درباره نیازتان بفرستید. ظرف یک روز با گزینه‌های صادقانه پاسخ می‌دهیم." } },
      { q: { en: "What does it cost?", fa: "هزینه چقدر است؟" }, a: { en: "Published above. Scope changes are quoted before work starts.", fa: "بالا منتشر شده است. تغییر دامنه پیش از شروع کار قیمت می‌گیرد." } },
      { q: { en: "Do you offer guarantees?", fa: "تضمین می‌دهید؟" }, a: { en: "Milestones with acceptance criteria. If a milestone misses, we fix it free.", fa: "نقاط عطف با معیار پذیرش. اگر نقطه‌ای نرسید، رایگان درستش می‌کنیم." } },
    ],
    ctaTitle: { en: "Let's talk", fa: "گفت‌وگو کنیم" },
    ctaSub: { en: "Short message, quick reply, honest answer.", fa: "پیام کوتاه، پاسخ سریع، پاسخ صادقانه." },
    contactSub: { en: "Questions, quotes and collaborations.", fa: "پرسش، استعلام قیمت و همکاری." },
    galleryCaptions: { en: ["Recent work", "Behind the scenes", "Team offsite", "Process wall", "Tools we use", "Reading shelf"], fa: ["کارهای اخیر", "پشت صحنه", "سفر تیمی", "دیوار فرایند", "ابزارهای ما", "قفسه مطالعه"] },
    pricingTitle: { en: "Pricing", fa: "تعرفه‌ها" },
    plans: [
      { name: { en: "Starter", fa: "پایه" }, price: "$120", period: { en: "one session", fa: "یک جلسه" }, features: { en: ["90 minutes", "Written plan", "Follow-up email"], fa: ["۹۰ دقیقه", "برنامه مکتوب", "ایمیل پیگیری"] } },
      { name: { en: "Project", fa: "پروژه" }, price: "$1,800", period: { en: "per project", fa: "برای هر پروژه" }, features: { en: ["Full delivery", "Weekly updates", "Post-launch support"], fa: ["تحویل کامل", "گزارش هفتگی", "پشتیبانی پس از انتشار"] } },
      { name: { en: "Retainer", fa: "دائم" }, price: "$900", period: { en: "per month", fa: "ماهانه" }, features: { en: ["Priority access", "Flexible scope", "Quarterly review"], fa: ["اولویت دسترسی", "دامنه منعطف", "بازبینی فصلی"] } },
    ],
    posts: [
      { title: { en: "How we scope small", fa: "چطور دامنه را کوچک نگه می‌داریم" }, excerpt: { en: "The one-page brief that replaced our proposals.", fa: "بریف یک‌صفحه‌ای که جای پیشنهادهای ما را گرفت." }, tag: { en: "Process", fa: "فرایند" }, date: "2025-04-01" },
      { title: { en: "Five lessons from fifty projects", fa: "پنج درس از پنجاه پروژه" }, excerpt: { en: "Short, hard-won and possibly contradictory.", fa: "کوتاه، به‌دست‌آمده‌ی سخت و شاید متناقض." }, tag: { en: "Notes", fa: "یادداشت" }, date: "2025-03-09" },
      { title: { en: "Why we answer within a day", fa: "چرا ظرف یک روز پاسخ می‌دهیم" }, excerpt: { en: "The math behind our only marketing promise.", fa: "حساب پشت تنها قول بازاریابی ما." }, tag: { en: "Culture", fa: "فرهنگ" }, date: "2025-02-12" },
    ],
  },
};

// ---------- palette / vibe / showcase biasing ----------

const VIBES: Record<string, { primary: string; secondary: string }> = {
  warm: { primary: "#C2410C", secondary: "#F59E0B" },
  cool: { primary: "#0D9488", secondary: "#6366F1" },
  mono: { primary: "#334155", secondary: "#94A3B8" },
  vivid: { primary: "#DC2626", secondary: "#EC4899" },
  earth: { primary: "#4D7C0F", secondary: "#A16207" },
};

function normalizeBizType(t: string): BizType {
  const map: Record<string, BizType> = {
    restaurant: "restaurant", cafe: "cafe", portfolio: "portfolio", agency: "agency",
    saas: "saas", store: "store", clinic: "clinic", education: "education",
    gym: "gym", "real-estate": "real-estate", blog: "blog", other: "other",
  };
  return map[t] ?? "other";
}

function biasFromShowcase(showcaseSpec: unknown, fallback: { primary: string; secondary: string }) {
  // Showcase specJson is a style reference; borrow palette hexes when present.
  if (!showcaseSpec || typeof showcaseSpec !== "object") return fallback;
  const spec = showcaseSpec as { brand?: { colors?: Record<string, unknown> } };
  const p = spec.brand?.colors?.primary;
  const s = spec.brand?.colors?.secondary;
  const okHex = (v: unknown) => typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v);
  return {
    primary: okHex(p) ? (p as string) : fallback.primary,
    secondary: okHex(s) ? (s as string) : fallback.secondary,
  };
}

function logoTextOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

// ---------- generator ----------

// Phase 1: deterministic design-token/variant picks, seeded per site so two
// different intakes produce visibly different layout identities (S1 criterion
// 4). Same intake → same output (determinism preserved).
type DesignPick = {
  density: "compact" | "regular" | "airy";
  radius: "sharp" | "soft" | "rounded";
  motion: "none" | "subtle" | "expressive";
  align: "center" | "start";
  buttonStyle: "solid" | "gradient" | "outline";
  heroVariant: "centered" | "split" | "minimal";
  featuresVariant: "grid" | "list" | "strip";
  galleryVariant: "mosaic" | "rows";
  testimonialsVariant: "cards" | "quotes";
  homeOrder: 0 | 1 | 2;
};

function pickDesign(seedSource: string): DesignPick {
  const h = hashStr(seedSource);
  const at = <T>(arr: T[], salt: number): T => arr[(h >>> salt) % arr.length];
  return {
    density: at(["compact", "regular", "airy", "regular"] as const, 0),
    radius: at(["sharp", "soft", "rounded", "soft"] as const, 3),
    motion: at(["none", "subtle", "expressive", "subtle"] as const, 6),
    align: at(["center", "start"] as const, 9),
    buttonStyle: at(["solid", "gradient", "outline", "solid"] as const, 12),
    // split weighted 2/4: the split hero is the layout that carries the real
    // hero image slot (S4) — centered/minimal heroes stay image-free, so a
    // 50% split share is the sweet spot between variety and image coverage.
    heroVariant: at(["split", "split", "centered", "minimal"] as const, 15),
    featuresVariant: at(["grid", "list", "strip", "grid"] as const, 18),
    galleryVariant: at(["mosaic", "rows"] as const, 21),
    testimonialsVariant: at(["cards", "quotes"] as const, 24),
    homeOrder: at([0, 1, 2] as const, 27),
  };
}

// Small copy pools so identical section types across two sites don't share
// the exact same CTA wording (Phase 1: copy variety without an LLM).
function pickCtaLabels(seed: number, locale: SiteLocale): { primary: L; secondary: L } {
  const primaries: L[] = [
    { en: "Get started", fa: "شروع کنید" },
    { en: "Book a free intro", fa: "رزرو جلسه معرفی رایگان" },
    { en: "See it in action", fa: "ببینید چطور کار می‌کند" },
    { en: "Start the conversation", fa: "گفت‌وگو را شروع کنید" },
    { en: "Request a quote", fa: "استعلام قیمت بگیرید" },
  ];
  const secondaries: L[] = [
    { en: "Learn more", fa: "بیشتر بدانید" },
    { en: "How it works", fa: "چطور کار می‌کند" },
    { en: "Meet the team", fa: "با تیم آشنا شوید" },
    { en: "Browse our work", fa: "کارهای ما را ببینید" },
  ];
  return {
    primary: primaries[seed % primaries.length]!,
    secondary: secondaries[(seed >> 5) % secondaries.length]!,
  };
}

function pageSeo(brandName: string, slug: string, title: string, locale: SiteLocale, tagline: string): { title: string; description: string } {
  if (locale === "fa") {
    const desc =
      slug === "home"
        ? `${brandName} — ${tagline}`
        : `${title} | صفحه‌ی ${brandName}؛ ${tagline}`;
    return { title: slug === "home" ? `${brandName} | ${tagline}` : `${title} | ${brandName}`, description: desc.slice(0, 280) };
  }
  const desc =
    slug === "home"
      ? `${brandName} — ${tagline}`
      : `${title} — the ${slug} page of ${brandName}. ${tagline}`;
  return { title: slug === "home" ? `${brandName} | ${tagline}` : `${title} | ${brandName}`, description: desc.slice(0, 280) };
}

export function generateSiteSpec(intake: Intake, showcaseSpec?: unknown): SiteSpec {
  const type = normalizeBizType(intake.businessType);
  const tpl = TEMPLATES[type];
  const locale: SiteLocale =
    intake.contentLocales.includes("fa") && !intake.contentLocales.includes("en") ? "fa" : "en";

  const theme: "dark" | "light" = intake.theme === "light" ? "light" : "dark";
  const vibe = intake.vibe && VIBES[intake.vibe] ? VIBES[intake.vibe] : null;
  const colors = vibe
    ? biasFromShowcase(null, vibe)
    : biasFromShowcase(showcaseSpec, { primary: tpl.primary, secondary: tpl.secondary });
  const base = theme === "dark" ? DARK : LIGHT;

  const brandName = intake.siteName.trim() || "New Site";
  const desc = (intake.description || "").trim();

  // Per-site deterministic design identity (Phase 1).
  const dp = pickDesign(`${brandName}|${type}|${theme}`);

  const L = (v: L) => v[locale];
  const LIv = (v: { en: string[]; fa: string[] }) => v[locale];

  const pagesRequested = intake.pages.length > 0 ? intake.pages : ["home"];
  const has = (p: string) => pagesRequested.includes(p);
  const pageSlugs = pagesRequested.map((p) => safeSlug(p.replace(/\s+/g, "-")));

  const knownLabels: Record<string, L> = {
    home: { en: "Home", fa: "خانه" },
    about: { en: "About", fa: "درباره ما" },
    services: { en: "Services", fa: "خدمات" },
    gallery: { en: "Gallery", fa: "گالری" },
    blog: { en: "Blog", fa: "وبلاگ" },
    contact: { en: "Contact", fa: "تماس" },
    pricing: { en: "Pricing", fa: "تعرفه‌ها" },
    testimonials: { en: "Testimonials", fa: "نظرات" },
  };

  function pageMeta(slug: string): { title: string; navLabel: string } {
    const key = Object.keys(knownLabels).find((k) => safeSlug(slug) === k);
    if (key) {
      const label = L(knownLabels[key]!);
      return { title: label, navLabel: label };
    }
    const original = pagesRequested[pageSlugs.indexOf(slug)] ?? slug;
    return { title: original, navLabel: original };
  }

  const pages: SiteSpecPage[] = [];
  const nav: { label: string; pageSlug: string }[] = [];

  // Phase 1 (S1): EVERY page lands in the nav — the old `nav.length < 7`
  // cap silently dropped pages from the menu (audit problem 7 family).
  function addPage(slug: string, sections: SiteSpecSection[], navLabel: string) {
    const meta = pageMeta(slug);
    pages.push({
      slug,
      title: meta.title,
      navLabel: meta.navLabel,
      seo: pageSeo(brandName, slug, meta.title, locale, desc || L(tpl.tagline)),
      sections,
    });
    nav.push({ label: navLabel || meta.navLabel, pageSlug: slug });
  }

  const heroBadges: string[] = [];
  if (intake.fileNames && intake.fileNames.length > 0) {
    heroBadges.push(`${intake.fileNames.length} document${intake.fileNames.length > 1 ? "s" : ""} reviewed`);
  }
  if (intake.domainMode === "CUSTOM" && intake.customDomain) {
    heroBadges.push(intake.customDomain);
  }

  const ctaPool = pickCtaLabels(hashStr(brandName + type), locale);
  const heroCtaLabel = ctaPool.primary;

  function heroSection(pageSlug: string): SiteSpecSection {
    return {
      id: `${pageSlug}-hero`, type: "hero", variant: dp.heroVariant,
      props: {
        title: L(tpl.heroTitle),
        subtitle: L(tpl.heroSub),
        ctaLabel: heroCtaLabel,
        ctaHref: has("contact") ? "/contact" : "#",
        secondaryLabel: has("about") ? L(ctaPool.secondary) : undefined,
        secondaryHref: has("about") ? "/about" : undefined,
        badges: heroBadges.length > 0 ? heroBadges : undefined,
      },
    };
  }

  function featuresSection(id: string, subtitle?: string): SiteSpecSection {
    return {
      id, type: "features", variant: dp.featuresVariant,
      props: { title: L(tpl.featuresTitle), subtitle: subtitle || undefined, items: tpl.features.map((f) => ({ title: L(f.title), desc: L(f.desc) })) },
    };
  }

  function statsSection(id: string): SiteSpecSection {
    return { id, type: "stats", props: { items: tpl.stats.map((s) => ({ value: s.value, label: L(s.label) })) } };
  }

  function testimonialsSection(id: string): SiteSpecSection {
    return {
      id, type: "testimonials", variant: dp.testimonialsVariant,
      props: { title: L(tpl.testimonialsTitle), items: tpl.testimonials.map((t) => ({ quote: L(t.quote), author: t.author, role: L(t.role) })) },
    };
  }

  function ctaSection(id: string): SiteSpecSection {
    return {
      id, type: "cta",
      props: { title: L(tpl.ctaTitle), subtitle: L(tpl.ctaSub), buttonLabel: heroCtaLabel, buttonHref: has("contact") ? "/contact" : "#" },
    };
  }

  // HOME — section ORDER varies per site (Phase 1: layout/copy variety).
  if (has("home") || pagesRequested.every((p) => !Object.keys(knownLabels).includes(p))) {
    const homeSections: SiteSpecSection[] = [];
    if (dp.homeOrder === 0) {
      homeSections.push(heroSection("home"), featuresSection("home-features", desc || undefined), statsSection("home-stats"), testimonialsSection("home-testimonials"), ctaSection("home-cta"));
    } else if (dp.homeOrder === 1) {
      homeSections.push(heroSection("home"), statsSection("home-stats"), featuresSection("home-features", desc || undefined), testimonialsSection("home-testimonials"), ctaSection("home-cta"));
    } else {
      homeSections.push(heroSection("home"), testimonialsSection("home-testimonials"), featuresSection("home-features", desc || undefined), statsSection("home-stats"), ctaSection("home-cta"));
    }
    addPage("home", homeSections, locale === "fa" ? "خانه" : "Home");
  }

  // ABOUT
  if (has("about")) {
    const body = LIv(tpl.aboutBody);
    const enriched = desc ? [...body, desc] : body;
    addPage("about", [
      { id: "about-main", type: "about", props: { title: L(tpl.aboutTitle), body: enriched, points: tpl.features.map((f) => L(f.title)) } },
      statsSection("about-stats"),
    ], L(knownLabels.about!));
  }

  // SERVICES
  if (has("services")) {
    addPage("services", [
      {
        id: "services-main", type: "services",
        props: { title: L(tpl.servicesTitle), subtitle: desc || undefined, items: tpl.services.map((s) => ({ title: L(s.title), desc: L(s.desc), price: s.price ? L(s.price) : undefined })) },
      },
      {
        id: "services-faq", type: "faq",
        props: { title: L(tpl.faqTitle), items: tpl.faq.map((f) => ({ q: L(f.q), a: L(f.a) })) },
      },
    ], L(knownLabels.services!));
  }

  // GALLERY
  if (has("gallery")) {
    addPage("gallery", [
      {
        id: "gallery-main", type: "gallery", variant: dp.galleryVariant,
        props: {
          title: locale === "fa" ? "گالری" : "Gallery",
          subtitle: locale === "fa" ? "گلچینی از لحظه‌ها و کارها" : "A selection of moments and work",
          items: LIv(tpl.galleryCaptions).map((c) => ({ caption: c })),
        },
      },
    ], L(knownLabels.gallery!));
  }

  // BLOG
  if (has("blog")) {
    addPage("blog", [
      {
        id: "blog-list", type: "blog-list",
        props: { title: locale === "fa" ? "وبلاگ" : "Blog", posts: tpl.posts.map((p) => ({ title: L(p.title), excerpt: L(p.excerpt), tag: L(p.tag), date: p.date })) },
      },
    ], L(knownLabels.blog!));
  }

  // CONTACT
  // Contact fields are left EMPTY on purpose (Phase 0, problem 12): fabricated
  // phone numbers / addresses looked real but were fake. The contact section
  // renders an explicit hint for empty fields instead.
  if (has("contact")) {
    addPage("contact", [
      {
        id: "contact-main", type: "contact",
        props: {
          title: L(knownLabels.contact!),
          subtitle: L(tpl.contactSub),
          email: "",
          phone: "",
          address: "",
          hours: "",
        },
      },
    ], L(knownLabels.contact!));
  }

  // PRICING
  if (has("pricing")) {
    addPage("pricing", [
      {
        id: "pricing-main", type: "pricing",
        props: {
          title: L(tpl.pricingTitle),
          plans: tpl.plans.map((p, i) => ({ name: L(p.name), price: p.price, period: L(p.period), features: LIv(p.features), featured: i === 1 })),
        },
      },
      {
        id: "pricing-faq", type: "faq",
        props: { title: L(tpl.faqTitle), items: tpl.faq.map((f) => ({ q: L(f.q), a: L(f.a) })) },
      },
    ], L(knownLabels.pricing!));
  }

  // TESTIMONIALS page
  if (has("testimonials")) {
    addPage("testimonials", [
      testimonialsSection("testimonials-main"),
      statsSection("testimonials-stats"),
    ], L(knownLabels.testimonials!));
  }

  // Custom pages (anything not built above)
  pagesRequested.forEach((original, idx) => {
    const slug = pageSlugs[idx]!;
    if (pages.some((p) => p.slug === slug)) return;
    if (Object.keys(knownLabels).includes(slug)) return;
    addPage(slug, [
      {
        id: `${slug}-hero`, type: "hero", variant: dp.heroVariant,
        props: {
          title: original,
          subtitle: desc || (locale === "fa" ? "این بخش به‌زودی با محتوای اختصاصی تکمیل می‌شود." : "This section will be filled with dedicated content shortly."),
          ctaLabel: heroCtaLabel,
          ctaHref: has("contact") ? "/contact" : "#",
        },
      },
      {
        id: `${slug}-text`, type: "text",
        props: {
          title: original,
          body: locale === "fa"
            ? [`${original} — ${desc || tpl.tagline.fa}`, tpl.aboutBody.fa[0]]
            : [`${original} — ${desc || tpl.tagline.en}`, tpl.aboutBody.en[0]],
        },
      },
    ], original);
  });

  const spec: SiteSpec = {
    version: 1,
    locale,
    contentLocales: intake.contentLocales,
    design: {
      density: dp.density,
      radius: dp.radius,
      motion: dp.motion,
      align: dp.align,
      buttonStyle: dp.buttonStyle,
    },
    brand: {
      name: brandName,
      tagline: desc || L(tpl.tagline),
      logoText: logoTextOf(brandName),
      colors: { primary: colors.primary, secondary: colors.secondary, bg: base.bg, surface: base.surface, text: base.text, muted: base.muted },
      font: tpl.font,
      theme,
    },
    nav,
    pages,
    footer: {
      columns: [
        {
          title: locale === "fa" ? "صفحات" : "Pages",
          links: nav.map((n) => ({ label: n.label, href: `/${n.pageSlug}` })),
        },
        {
          title: locale === "fa" ? "ارتباط" : "Connect",
          links: [
            { label: locale === "fa" ? "تماس با ما" : "Contact", href: has("contact") ? "/contact" : "#" },
            { label: locale === "fa" ? "شبکه‌های اجتماعی" : "Social", href: "#" },
          ],
        },
        {
          title: locale === "fa" ? "حقوقی" : "Legal",
          links: [
            { label: locale === "fa" ? "حریم خصوصی" : "Privacy", href: "#" },
            { label: locale === "fa" ? "شرایط استفاده" : "Terms", href: "#" },
          ],
        },
      ],
      copyright: locale === "fa"
        ? `© ${new Date().getFullYear()} ${brandName}. تمام حقوق محفوظ است.`
        : `© ${new Date().getFullYear()} ${brandName}. All rights reserved.`,
    },
  };

  return spec;
}
