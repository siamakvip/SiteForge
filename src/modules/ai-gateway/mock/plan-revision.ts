// Deterministic revision planner: keyword-based intents (EN + FA keywords)
// producing ChangePlan diff ops. Real AI (when configured) must return the same
// {summary, ops} JSON shape — see prompts.ts.
//
// Phase 1 (S2): the planner is now content-aware — text-rewrite intents read
// the CURRENT section text from the spec and transform it (sentence-splitting
// professionalizer), instead of stamping canned headlines over everything.
// Follow-up awareness: recentMessages inform whether the previous edit should
// be extended (e.g. "make it shorter").

import type { ChangePlanDiff, ChangePlanOp, SiteSpec, SiteLocale } from "../spec";
import { hashStr } from "./generate-site-spec";
import type { RevisionEditorContext } from "@/modules/editor/refs";

const COLOR_POOL = ["#6366F1", "#8B5CF6", "#22D3EE", "#C2410C", "#059669", "#DC2626", "#0D9488", "#7C3AED", "#E11D48", "#D97706"];

type RevisionContext = {
  sectionList?: string;
  recentMessages?: { role: "user" | "assistant"; content: string }[];
  /** Roadmap V8 — numbered element refs from the Visual Editor. */
  editorContext?: RevisionEditorContext;
};

const HERO_HEADLINES: Record<SiteLocale, string[]> = {
  en: [
    "Made for the way you actually work",
    "Everything you need, nothing you don't",
    "The upgrade your routine was waiting for",
    "Quietly excellent, loudly effective",
    "Where good ideas come to stay",
  ],
  fa: [
    "ساخته‌شده برای شیوه واقعی کار شما",
    "هر چه لازم داری، بدون اضافات",
    "ارتقایی که روتینت منتظرش بود",
    "آرام عالی، پرقدرت مؤثر",
    "جایی که ایده‌های خوب می‌مانند",
  ],
};

function hasAny(text: string, words: string[]): boolean {
  return words.some((w) => text.includes(w));
}

// ---------- deterministic text professionalizer (S2 core) ----------

const FA_FILLERS = ["خیلی", "کاملاً", "در واقع", "البته"];
const EN_FILLERS = ["very", "really", "just", "basically", "actually"];

/**
 * Transform the CURRENT copy in place: trims filler words, capitalizes EN
 * sentences, and appends one concrete closing sentence tied to the brand.
 * Deterministic; never invents facts not present in the input.
 */
function professionalizeText(text: string, locale: SiteLocale, brandName: string): string {
  let out = text.trim();
  if (!out) return out;
  const fillers = locale === "fa" ? FA_FILLERS : EN_FILLERS;
  for (const f of fillers) {
    out = out.replace(new RegExp(`\\b${f}\\s+`, "gi"), "");
    out = out.replace(new RegExp(`${f}\\s+`, "gi"), locale === "fa" ? "" : "");
  }
  if (locale === "en") {
    out = out.replace(/(^|[.!?]\s+)([a-z])/g, (_m, p1, p2) => `${p1}${p2.toUpperCase()}`);
  } else {
    // Persian: normalize spacing before punctuation, half-space cleanups.
    out = out.replace(/\s+([،؛:!؟.])/g, "$1").replace(/ +/g, " ");
  }
  const closing = locale === "fa"
    ? ` ${brandName} این را در هر جزئیات کارش جدی می‌گیرد.`
    : ` ${brandName} takes this seriously in every detail of the work.`;
  if (!out.endsWith(".") && !out.endsWith("!") && !out.endsWith("؟") && !out.endsWith("؟")) {
    out += locale === "fa" ? "." : ".";
  }
  return out + closing;
}

function professionalizeBody(body: unknown, locale: SiteLocale, brandName: string): string[] {
  if (!Array.isArray(body)) return [];
  return body
    .filter((p): p is string => typeof p === "string" && p.trim().length > 0)
    .map((p) => professionalizeText(p, locale, brandName));
}

/** Find the section a rewrite request most plausibly targets. */
function findTargetSection(spec: SiteSpec, msg: string): { pageSlug: string; sectionId?: string; section: { id: string; type: string; props: Record<string, unknown> } } | null {
  const wantsAbout = hasAny(msg, ["about", "درباره"]);
  const wantsHero = hasAny(msg, ["hero", "headline", "سرتیتر", "تیتر"]);
  const pages = wantsAbout
    ? spec.pages.filter((p) => p.slug.includes("about") || p.title.includes("درباره"))
    : spec.pages;
  for (const page of pages.length > 0 ? pages : spec.pages) {
    let section = page.sections.find((s) => s.type === "about") ?? page.sections.find((s) => s.type === "text");
    if (wantsHero) section = page.sections.find((s) => s.type === "hero");
    section = section ?? page.sections.find((s) => ["about", "text", "hero"].includes(s.type));
    if (section && (typeof section.props.body !== "undefined" || typeof section.props.title === "string")) {
      return { pageSlug: page.slug, sectionId: section.id, section };
    }
  }
  return null;
}

export function planRevision(
  spec: SiteSpec,
  userMessage: string,
  context: RevisionContext = {}
): ChangePlanDiff {
  const msg = normalizeDigits(userMessage.toLowerCase());
  const seed = hashStr(userMessage);
  const locale: SiteLocale = spec.locale === "fa" ? "fa" : "en";
  const ops: ChangePlanOp[] = [];

  // ---------- Roadmap V8: editor-ref targeting (selection beats keywords) ----------
  // When the request carries editor refs, the numbered/selected element is the
  // targeting truth; keyword guessing runs only as a fallback.
  const editorOps = context.editorContext ? planForEditorTarget(spec, context.editorContext, msg, locale, seed, userMessage) : null;
  if (editorOps && editorOps.ops.length > 0) return editorOps;

  // Follow-up awareness (Phase 1): "shorter/کوتاه‌تر" against the previous
  // rewrite compresses the last assistant-proposed change's target text.
  const wantsShorter = hasAny(msg, ["shorter", "condense", "کوتاه", "خلاصه"]);
  const prevAssistant = (context.recentMessages ?? []).filter((m) => m.role === "assistant").slice(-1)[0]?.content ?? "";

  const wantsLight = hasAny(msg, ["light theme", "light mode", "روشن", "تم روشن", "سفید"]);
  const wantsDark = hasAny(msg, ["dark theme", "dark mode", "تیره", "تم تیره", "شبانه"]);
  const wantsColor = hasAny(msg, ["color", "colour", "palette", "brand color", "رنگ", "پالت"]);
  const wantsHeadline = hasAny(msg, ["headline", "hero title", "hero text", "سرتیتر", "تیتر", "عنوان اصلی"]);
  const wantsText = hasAny(msg, ["rewrite", "copy", "wording", "text", "متن", "بازنویسی", "نگارش", "حرفه‌ای", "professional", "بهتر"]);
  const wantsSection = hasAny(msg, ["add a section", "add section", "new section", "add a faq", "faq", "testimonials", "pricing section", "gallery", "بخش", "سکشن", "افزودن", "اضافه"]);
  const wantsPricing = hasAny(msg, ["price", "pricing", "قیمت", "تعرفه"]);
  const wantsContact = hasAny(msg, ["contact", "email", "phone", "address", "تماس", "ایمیل", "تلفن", "نشانی", "آدرس"]);

  // 1. theme intent
  if (wantsDark || wantsLight) {
    ops.push({
      type: "setTheme",
      params: { theme: wantsLight ? "light" : "dark" },
    });
  }

  // 2. color intent
  if (wantsColor) {
    ops.push({
      type: "setBrandColor",
      params: {
        primary: COLOR_POOL[seed % COLOR_POOL.length],
        secondary: COLOR_POOL[(seed >> 3) % COLOR_POOL.length],
      },
    });
  }

  // 3. headline intent → rewrite hero title (sectionId from the REAL hero)
  if (wantsHeadline) {
    const headline = HERO_HEADLINES[locale][seed % HERO_HEADLINES[locale].length];
    const homePage = spec.pages.find((p) => p.slug === "home") ?? spec.pages[0];
    const hero = homePage?.sections.find((s) => s.type === "hero");
    ops.push({
      type: "rewriteSectionText",
      params: {
        pageSlug: homePage?.slug ?? "home",
        sectionId: hero?.id,
        title: headline,
      },
    });
  }

  // 4. content-aware rewrite intent (S2): transform the CURRENT text.
  // Covers "make the about text more professional", "بازنویسی متن", and the
  // "shorter" follow-up (compress the body the last turn touched).
  if ((wantsText && !wantsHeadline) || wantsShorter) {
    const target = findTargetSection(spec, msg + " " + prevAssistant);
    if (target) {
      const body = target.section.props.body;
      if (Array.isArray(body) && body.length > 0) {
        let newBody = professionalizeBody(body, locale, spec.brand.name);
        if (wantsShorter) {
          newBody = newBody.map((p) => (p.length > 180 ? `${p.slice(0, 177).trimEnd()}…` : p)).slice(0, 2);
        }
        ops.push({
          type: "rewriteSectionText",
          params: {
            pageSlug: target.pageSlug,
            sectionId: target.sectionId,
            body: newBody,
          },
        });
      } else if (typeof target.section.props.title === "string") {
        ops.push({
          type: "rewriteSectionText",
          params: {
            pageSlug: target.pageSlug,
            sectionId: target.sectionId,
            title: professionalizeText(target.section.props.title, locale, spec.brand.name),
          },
        });
      }
    }
  }

  // 5. add-section intent
  if (wantsSection) {
    let sectionType: "faq" | "testimonials" | "pricing" | "gallery" = "faq";
    if (hasAny(msg, ["testimonial", "نظر", "تجربه"])) sectionType = "testimonials";
    else if (hasAny(msg, ["pricing", "قیمت", "تعرفه"])) sectionType = "pricing";
    else if (hasAny(msg, ["gallery", "گالری", "عکس"])) sectionType = "gallery";

    const props: Record<string, unknown> =
      sectionType === "faq"
        ? {
            title: locale === "fa" ? "پرسش‌های متداول" : "Frequently asked questions",
            items: locale === "fa"
              ? [
                  { q: "چطور شروع کنم؟", a: "کافی است پیام بدهید؛ ظرف یک روز با برنامه‌ی مشخص پاسخ می‌گیرید." },
                  { q: "پشتیبانی چطور است؟", a: "پاسخ‌ها ظرف چند ساعت و تعمیرها ظرف چند روز انجام می‌شود." },
                ]
              : [
                  { q: "How do we start?", a: "Send a short note and you'll get a concrete plan within a day." },
                  { q: "What about support?", a: "Answers within hours, fixes within days — no ticket maze." },
                ],
          }
        : sectionType === "testimonials"
          ? {
              title: locale === "fa" ? "نظر مشتری‌ها" : "What clients say",
              items: locale === "fa"
                ? [{ quote: "کیفیت کار از انتظارم بالاتر بود. دوباره همکاری می‌کنم.", author: "مشتری سال دوم" }]
                : [{ quote: "The quality exceeded what I expected. We'll work together again.", author: "Second-year client" }],
            }
          : sectionType === "pricing"
            ? {
                title: locale === "fa" ? "تعرفه‌ها" : "Pricing",
                plans: [
                  { name: locale === "fa" ? "پایه" : "Starter", price: "$49", period: locale === "fa" ? "ماهانه" : "per month", features: locale === "fa" ? ["شروع سریع", "پشتیبانی ایمیلی"] : ["Quick start", "Email support"] },
                  { name: locale === "fa" ? "حرفه‌ای" : "Pro", price: "$99", period: locale === "fa" ? "ماهانه" : "per month", features: locale === "fa" ? ["همه امکانات", "پشتیبانی اولویت‌دار"] : ["All features", "Priority support"], featured: true },
                ],
              }
            : {
                title: locale === "fa" ? "گالری" : "Gallery",
                items: [{ caption: locale === "fa" ? "نمونه ۱" : "Sample 1" }, { caption: locale === "fa" ? "نمونه ۲" : "Sample 2" }],
              };

    ops.push({
      type: "addSection",
      params: { pageSlug: "home", sectionType, props },
    });
  }

  // 6. pricing intent (without section add)
  else if (wantsPricing && !wantsSection) {
    const pricingPage = spec.pages.find((p) => p.slug === "pricing") ?? spec.pages[0];
    ops.push({
      type: "rewriteSectionText",
      params: {
        pageSlug: pricingPage.slug,
        sectionId: pricingPage.sections.find((s) => s.type === "pricing")?.id,
        title: locale === "fa" ? "تعرفه‌های تازه" : "Fresh pricing",
      },
    });
  }

  // 7. contact intent — self-describing placeholders, never fabricated data
  // (Phase 0, problem 12): the user is meant to replace these right away.
  if (wantsContact) {
    ops.push({
      type: "updateContact",
      params: {
        phone: locale === "fa" ? "شماره تماس شما" : "Your phone number",
        hours: locale === "fa" ? "ساعات کاری خود را وارد کنید" : "Your business hours",
      },
    });
  }

  // ---------- Phase 5 intents (chat function-calling ops) ----------

  // 9. delete-page intent — "delete the about page" / "حذف صفحه درباره ما".
  // Page match: explicit slug mention (about/gallery/…) or title word overlap.
  const wantsDeletePage = hasAny(msg, ["delete", "remove", "حذف"]) && hasAny(msg, ["page", "صفحه"]);
  if (wantsDeletePage && spec.pages.length > 1) {
    const target = spec.pages
      .filter((p) => p.slug !== (spec.pages[0]?.slug ?? "home")) // never propose deleting the entry page
      .map((p) => ({ page: p, score: wordOverlap(msg, p.slug + " " + p.title) }))
      .sort((a, b) => b.score - a.score)[0];
    if (target && target.score > 0) {
      ops.push({ type: "deletePage", params: { pageSlug: target.page.slug } });
    } else {
      // No recognizable target — take the LAST non-home page (deterministic).
      const fallback = spec.pages.slice(1).at(-1);
      if (fallback) ops.push({ type: "deletePage", params: { pageSlug: fallback.slug } });
    }
  }

  // 10. move-section intent — "move the faq up/down" / "این سکشن را بالا ببر".
  const wantsUp = hasAny(msg, ["move up", "بالا", "ببر"]);
  const wantsDown = hasAny(msg, ["move down", "down", "پایین"]);
  if ((wantsUp || wantsDown) && hasAny(msg, ["section", "سکشن", "بخش", "move", "جابه"])) {
    const target = findSectionByMention(spec, msg) ?? findTargetSection(spec, msg);
    if (target) {
      ops.push({
        type: "moveSection",
        params: { pageSlug: target.pageSlug, sectionId: target.sectionId, direction: wantsUp && !wantsDown ? "up" : "down" },
      });
    }
  }

  // 11. replace-image intent — "replace the hero image with …" / "عکس اول را عوض کن".
  const wantsImage = hasAny(msg, ["image", "photo", "picture", "عکس", "تصویر", "عوض کن", "replace image"]);
  const wantsReplace = hasAny(msg, ["replace", "change", "different", "عوض", "تغییر", "جایگزین"]);
  if (wantsImage && wantsReplace) {
    const target = findSectionByMention(spec, msg) ?? findTargetSection(spec, msg);
    const section = target?.section;
    const items = Array.isArray(section?.props.items) ? (section?.props.items as Record<string, unknown>[]) : undefined;
    const query = locale === "fa" ? "تصویر تازه و مرتبط با کسب‌وکار" : "fresh on-topic business photo";
    if (section && items && items.length > 0) {
      // Gallery-like section: replace the FIRST item's image slot.
      ops.push({
        type: "replaceImage",
        params: { pageSlug: target!.pageSlug, sectionId: target!.sectionId, imageQuery: query, itemIndex: 0 },
      });
    } else if (section) {
      ops.push({
        type: "replaceImage",
        params: { pageSlug: target!.pageSlug, sectionId: target!.sectionId, imageQuery: query },
      });
    }
  }

  // 8. fallback: rewrite the hero of every leading page from CURRENT content.
  if (ops.length === 0) {
    const homePage = spec.pages.find((p) => p.slug === "home") ?? spec.pages[0];
    const hero = homePage?.sections.find((s) => s.type === "hero");
    if (hero && typeof hero.props.subtitle === "string" && hero.props.subtitle.trim()) {
      ops.push({
        type: "rewriteSectionText",
        params: {
          pageSlug: homePage?.slug ?? "home",
          sectionId: hero.id,
          subtitle: professionalizeText(hero.props.subtitle, locale, spec.brand.name),
        },
      });
    } else {
      const headline = HERO_HEADLINES[locale][(seed >> 2) % HERO_HEADLINES[locale].length];
      ops.push({
        type: "rewriteSectionText",
        params: { pageSlug: homePage?.slug ?? "home", sectionId: hero?.id, title: headline },
      });
    }
    // refresh one section headline per non-home page
    for (const page of spec.pages.slice(1, 4)) {
      const first = page.sections[0];
      ops.push({
        type: "rewriteSectionText",
        params: {
          pageSlug: page.slug,
          sectionId: first?.id,
          title: HERO_HEADLINES[locale][hashStr(page.slug + userMessage) % HERO_HEADLINES[locale].length],
        },
      });
    }
  }

  const summary = locale === "fa"
    ? `بر اساس درخواست شما ${ops.length} تغییر پیشنهاد شد: ${ops.map((o) => opNameFa(o)).join("، ")}.`
    : `Based on your request, I propose ${ops.length} change${ops.length > 1 ? "s" : ""}: ${ops.map((o) => opNameEn(o)).join(", ")}.`;

  return { summary, ops };
}

function opNameEn(op: ChangePlanOp): string {
  switch (op.type) {
    case "setBrandColor": return "update the brand palette";
    case "setTheme": return `switch to ${op.params.theme === "light" ? "light" : "dark"} theme`;
    case "rewriteSectionText": return "rewrite section copy";
    case "addSection": return "add a new section";
    case "updateContact": return "update contact details";
    case "addContentType": return "add a new content type";
    case "deletePage": return `delete the page "${String(op.params.pageSlug ?? "")}"`;
    case "moveSection": return `move a section ${op.params.direction === "up" ? "up" : "down"}`;
    case "replaceImage": return "replace an image";
    case "patchSectionProps": return "patch element props";
    case "updateShell": return "update the shared header/footer";
    default: return "apply an edit";
  }
}
function opNameFa(op: ChangePlanOp): string {
  switch (op.type) {
    case "setBrandColor": return "به‌روزرسانی پالت برند";
    case "setTheme": return `تغییر تم به ${op.params.theme === "light" ? "روشن" : "تیره"}`;
    case "rewriteSectionText": return "بازنویسی متن بخش";
    case "addSection": return "افزودن بخش جدید";
    case "updateContact": return "به‌روزرسانی اطلاعات تماس";
    case "addContentType": return "افزودن نوع محتوای جدید";
    case "deletePage": return `حذف صفحه «${String(op.params.pageSlug ?? "")}»`;
    case "moveSection": return `جابه‌جایی سکشن به ${op.params.direction === "up" ? "بالا" : "پایین"}`;
    case "replaceImage": return "تعویض تصویر";
    case "patchSectionProps": return "به‌روزرسانی ویژگی‌های عنصر";
    case "updateShell": return "به‌روزرسانی سربرگ/پاورقی مشترک";
    default: return "اعمال تغییر";
  }
}

// Word-overlap score for matching a page mention in the user message
// (Unicode-aware so Persian page titles match too).
function wordOverlap(text: string, target: string): number {
  const words = target
    .toLowerCase()
    .split(/[\s\-_/]+/)
    .filter((w) => w.length > 1);
  return words.reduce((acc, w) => acc + (text.includes(w) ? 1 : 0), 0);
}

// ---------- Roadmap V8: editor-ref deterministic planning ----------

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
function normalizeDigits(text: string): string {
  return text.replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)));
}

/** Pull an explicit new value out of the message: «...», "...", «...», '...',
 *  or a `: value` tail. Deterministic — never invents what it cannot extract. */
function extractQuoted(msg: string): string | null {
  const patterns = [
    /«([^»]{1,300})»/,
    /"([^"\n]{1,300})"/,
    /“([^”\n]{1,300})”/,
    /'([^'\n]{1,300})'/,
    /[:,：]\s*(.{3,300})$/,
  ];
  for (const re of patterns) {
    const m = re.exec(msg);
    if (m?.[1]?.trim()) return m[1].trim();
  }
  return null;
}

function parseRefNumFromMessage(msg: string): number | null {
  const m = /(?:element|المان|عنصر|el|#)\s*#?(\d{1,2})/.exec(msg);
  if (!m) return null;
  const n = Number.parseInt(m[1], 10);
  return Number.isInteger(n) && n >= 1 ? n : null;
}

function resolveEditorTarget(editor: RevisionEditorContext, msg: string): RevisionEditorContext["refs"][number] | null {
  const byNum = (n: number) => editor.refs.find((r) => r.num === n) ?? null;
  const selected = editor.selectionNums.find((n) => byNum(n));
  if (selected) return byNum(selected);
  const parsed = parseRefNumFromMessage(msg);
  if (parsed) return byNum(parsed);
  return null;
}

function findSection(spec: SiteSpec, pagePath: string, sectionId?: string) {
  const page = spec.pages.find((p) => p.slug === pagePath);
  const section = page?.sections.find((s) => s.id === sectionId);
  return page && section ? { page, section } : null;
}

/**
 * Deterministic planner for an editor-ref target. Returns null when the
 * message carries no editor ref at all (caller falls back to legacy keyword
 * planning); returns { ops: [] } semantics only via an empty ops list —
 * the caller then also falls back.
 */
function planForEditorTarget(
  spec: SiteSpec,
  editor: RevisionEditorContext,
  msg: string,
  locale: SiteLocale,
  seed: number,
  rawMessage: string
): ChangePlanDiff | null {
  const target = resolveEditorTarget(editor, msg);
  if (!target) return null;

  const wantsImage = hasAny(msg, ["image", "photo", "picture", "عکس", "تصویر"]);
  const wantsReplace = hasAny(msg, ["replace", "change", "different", "عوض", "تغییر", "جایگزین"]);
  const wantsShorter = hasAny(msg, ["shorter", "condense", "کوتاه", "خلاصه"]);
  const wantsColor = hasAny(msg, ["color", "colour", "palette", "brand color", "رنگ", "پالت"]);
  const wantsThemeLight = hasAny(msg, ["light theme", "light mode", "روشن", "تم روشن", "سفید"]);
  const wantsThemeDark = hasAny(msg, ["dark theme", "dark mode", "تیره", "تم تیره", "شبانه"]);
  // Quoted values come from the RAW message — lowercasing would corrupt them.
  const quoted = extractQuoted(rawMessage);
  const propKeyMatch = /field props\.([A-Za-z0-9_]+)/.exec(msg);

  // Whole-site scope wins over the element when the intent is site-wide.
  if (wantsThemeLight || wantsThemeDark) {
    return { summary: summaryFor(locale, "setTheme", target.num), ops: [{ type: "setTheme", params: { theme: wantsThemeLight ? "light" : "dark" } }] };
  }
  if (wantsColor && (wantsReplace || !quoted)) {
    return {
      summary: summaryFor(locale, "setBrandColor", target.num),
      ops: [{ type: "setBrandColor", params: { primary: COLOR_POOL[seed % COLOR_POOL.length], secondary: COLOR_POOL[(seed >> 3) % COLOR_POOL.length] } }],
    };
  }

  // ---- shared chrome scope: the ORIGINAL definition, never one page ----
  if (target.shellArea === "footer") {
    const ops: ChangePlanOp[] = [];
    const current = spec.footer.copyright;
    if (quoted) ops.push({ type: "updateShell", params: { footer: { copyright: quoted.slice(0, 160) } } });
    else if (wantsShorter) ops.push({ type: "updateShell", params: { footer: { copyright: current.length > 80 ? `${current.slice(0, 77).trimEnd()}…` : current } } });
    else ops.push({ type: "updateShell", params: { footer: { copyright: professionalizeText(current, locale, spec.brand.name).slice(0, 160) } } });
    return { summary: summaryFor(locale, "updateFooter", target.num), ops };
  }
  if (target.shellArea === "nav") {
    const nav = spec.nav.map((n) => ({ label: n.label, pagePath: n.pageSlug }));
    const ops: ChangePlanOp[] = [];
    const wantsRemove = hasAny(msg, ["remove", "delete", "حذف", "بردار"]);
    const wantsAdd = hasAny(msg, ["add", "اضافه", "افزودن"]);
    if (wantsRemove && nav.length > 1) {
      const hit = nav.map((n, i) => ({ i, score: wordOverlap(msg, `${n.label} ${n.pagePath}`) })).sort((a, b) => b.score - a.score)[0];
      if (hit && hit.score > 0) nav.splice(hit.i, 1);
      else nav.pop();
    } else if (wantsAdd || wantsRemove) {
      const label = quoted ?? (locale === "fa" ? "صفحه تازه" : "New page");
      const base = safeSlugOf(label);
      if (!nav.some((n) => n.pagePath === base)) nav.push({ label: label.slice(0, 60), pagePath: base });
    } else if (quoted) {
      // Rename the first nav entry to the quoted label (deterministic choice).
      if (nav.length > 0) nav[0] = { ...nav[0], label: quoted.slice(0, 60) };
    }
    if (nav.length > 0) {
      ops.push({ type: "updateShell", params: { nav } });
      return { summary: summaryFor(locale, "updateNav", target.num), ops };
    }
    return null;
  }

  // ---- element scope: a real section on a real page ----
  const found = findSection(spec, editor.pagePath, target.sectionId);
  if (!found) return null;
  const { page, section } = found;

  if (wantsImage && wantsReplace) {
    const query = locale === "fa" ? "تصویر تازه و مرتبط با کسب‌وکار" : "fresh on-topic business photo";
    return { summary: summaryFor(locale, "replaceImage", target.num), ops: [{ type: "replaceImage", params: { pageSlug: page.slug, sectionId: section.id, imageQuery: query } }] };
  }

  if (wantsShorter && Array.isArray(section.props.body)) {
    const body = professionalizeBody(section.props.body, locale, spec.brand.name)
      .map((p) => (p.length > 180 ? `${p.slice(0, 177).trimEnd()}…` : p))
      .slice(0, 2);
    return { summary: summaryFor(locale, "rewriteSectionText", target.num), ops: [{ type: "rewriteSectionText", params: { pageSlug: page.slug, sectionId: section.id, body } }] };
  }

  // Explicit prop patch ("set the title of element 2 to «...»") — the task
  // message carries `field props.x` when the user edited a bound element.
  const patchProps: Record<string, unknown> = {};
  const wantsTitle = hasAny(msg, ["title", "headline", "تیتر", "عنوان"]);
  const wantsSubtitle = hasAny(msg, ["subtitle", "description", "زیرعنوان", "توضیح"]);
  if (quoted && propKeyMatch) {
    patchProps[propKeyMatch[1]] = quoted.slice(0, 400);
  } else if (quoted && wantsTitle) {
    patchProps.title = quoted.slice(0, 120);
  } else if (quoted && wantsSubtitle) {
    patchProps.subtitle = quoted.slice(0, 300);
  } else if (wantsTitle && !quoted) {
    patchProps.title = HERO_HEADLINES[locale][seed % HERO_HEADLINES[locale].length];
  } else if (!quoted && !wantsImage) {
    // Plain "rewrite/improve element N" — professionalize the CURRENT copy.
    if (typeof section.props.title === "string" && section.props.title.trim()) {
      patchProps.title = professionalizeText(section.props.title, locale, spec.brand.name);
    } else if (Array.isArray(section.props.body) && section.props.body.length > 0) {
      return {
        summary: summaryFor(locale, "rewriteSectionText", target.num),
        ops: [{ type: "rewriteSectionText", params: { pageSlug: page.slug, sectionId: section.id, body: professionalizeBody(section.props.body, locale, spec.brand.name) } }],
      };
    }
  }
  if (Object.keys(patchProps).length > 0) {
    return {
      summary: summaryFor(locale, "patchSectionProps", target.num),
      ops: [{ type: "patchSectionProps", params: { pageSlug: page.slug, sectionId: section.id, props: patchProps } }],
    };
  }
  return null;
}

function safeSlugOf(label: string): string {
  return (
    label
      .toLowerCase()
      .trim()
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 60) || "page"
  );
}

function summaryFor(locale: SiteLocale, kind: string, num: number): string {
  const names: Record<string, { en: string; fa: string }> = {
    setTheme: { en: `switch the theme`, fa: "تغییر تم سایت" },
    setBrandColor: { en: `update the brand palette`, fa: "به‌روزرسانی پالت برند" },
    updateFooter: { en: `update the shared footer (#${num})`, fa: `به‌روزرسانی پاورقی مشترک (#${num})` },
    updateNav: { en: `update the shared header nav (#${num})`, fa: `به‌روزرسانی منوی سربرگ مشترک (#${num})` },
    replaceImage: { en: `replace the image of element #${num}`, fa: `تعویض تصویر عنصر #${num}` },
    rewriteSectionText: { en: `rewrite the copy of element #${num}`, fa: `بازنویسی متن عنصر #${num}` },
    patchSectionProps: { en: `update element #${num}`, fa: `به‌روزرسانی عنصر #${num}` },
  };
  const n = names[kind] ?? { en: "apply the edit", fa: "اعمال تغییر" };
  return locale === "fa" ? `بر اساس انتخاب شما، ${n.fa} انجام می‌شود.` : `Based on your selection, I will ${n.en}.`;
}

// Locate a section by its TYPE or id appearing in the message ("move the faq
// down", "replace the gallery image"). Persian type names fall back to the
// content-aware finder in the caller.
function findSectionByMention(spec: SiteSpec, msg: string): ReturnType<typeof findTargetSection> {
  for (const page of spec.pages) {
    for (const section of page.sections) {
      if (msg.includes(section.id) || msg.includes(section.type)) {
        return { pageSlug: page.slug, sectionId: section.id, section };
      }
    }
  }
  return null;
}
