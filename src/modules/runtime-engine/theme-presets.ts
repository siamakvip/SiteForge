// Theme presets — curated palette + font pairing shown in the wizard style
// step. Pure module (no server imports) so both client (wizard) and server
// (mock generator, prompts) can read it.
//
// Font pairing model:
//   heading: "sans" (Inter) | "display" (Space Grotesk) | "serif" (Playfair Display)
//   body:    "sans" (Inter) | "serif" (Lora)
// Persian (fa) sites always render in Vazirmatn regardless of pairing — the
// pairing applies to Latin content.

export type HeadingFont = "sans" | "display" | "serif";
export type BodyFont = "sans" | "serif";

export type ThemePreset = {
  id: string;
  label: { en: string; fa: string };
  desc: { en: string; fa: string };
  theme: "dark" | "light";
  colors: {
    primary: string;
    secondary: string;
    bg: string;
    surface: string;
    text: string;
    muted: string;
  };
  heading: HeadingFont;
  body: BodyFont;
};

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "tech-dark",
    label: { en: "Midnight Tech", fa: "تک تیره" },
    desc: { en: "Deep dark surfaces, violet/cyan accents, geometric display headings.", fa: "سطوح تیره عمیق، تاکید بنفش/فیروزه‌ای، تیترهای دیسپلی هندسی." },
    theme: "dark",
    colors: {
      primary: "#8B5CF6", secondary: "#22D3EE",
      bg: "#0C0C14", surface: "#14141F", text: "#ECECF1", muted: "#9CA3AF",
    },
    heading: "display",
    body: "sans",
  },
  {
    id: "bold-vivid",
    label: { en: "Bold Startup", fa: "استارتاپ جسور" },
    desc: { en: "High-energy dark theme with indigo/pink punch, big display type.", fa: "تم تیره پرانرژی با ضرب ایندیکو/صورتی و تایپ درشت." },
    theme: "dark",
    colors: {
      primary: "#6366F1", secondary: "#EC4899",
      bg: "#0F0E17", surface: "#1B1A27", text: "#F1F0F7", muted: "#A5A3B8",
    },
    heading: "display",
    body: "sans",
  },
  {
    id: "clean-light",
    label: { en: "Minimal Clean", fa: "مینیمال روشن" },
    desc: { en: "White canvas, blue/teal accents, quiet sans-serif everywhere.", fa: "بوم سفید، تاکید آبی/سبزآبی، سانس آرام در همه‌جا." },
    theme: "light",
    colors: {
      primary: "#2563EB", secondary: "#0D9488",
      bg: "#FFFFFF", surface: "#F8FAFC", text: "#0F172A", muted: "#64748B",
    },
    heading: "sans",
    body: "sans",
  },
  {
    id: "corporate",
    label: { en: "Corporate Trust", fa: "سازمانی رسمی" },
    desc: { en: "Calm steel blues, structured and serious, built for credibility.", fa: "آبی‌های آرام فولادی، ساختارمند و جدی، برای اعتمادسازی." },
    theme: "light",
    colors: {
      primary: "#1D4ED8", secondary: "#334155",
      bg: "#F8FAFC", surface: "#FFFFFF", text: "#1E293B", muted: "#64748B",
    },
    heading: "sans",
    body: "sans",
  },
  {
    id: "editorial",
    label: { en: "Elegant Editorial", fa: "سرمقاله‌ای شیک" },
    desc: { en: "Warm paper background, serif headlines and body, amber accents.", fa: "زمینه کاغذی گرم، تیتر و متن سریف، تاکید کهربایی." },
    theme: "light",
    colors: {
      primary: "#B45309", secondary: "#44403C",
      bg: "#FBFAF7", surface: "#FFFFFF", text: "#292524", muted: "#78716C",
    },
    heading: "serif",
    body: "serif",
  },
  {
    id: "warm-craft",
    label: { en: "Warm Craft", fa: "گرم و دست‌ساز" },
    desc: { en: "Cream surfaces, terracotta/ochre palette, serif headlines on sans body.", fa: "سطوح کرم، پالت خاکی/آجری، تیتر سریف روی متن سانس." },
    theme: "light",
    colors: {
      primary: "#C2410C", secondary: "#A16207",
      bg: "#FAF5EF", surface: "#FFFFFF", text: "#292524", muted: "#A8A29E",
    },
    heading: "serif",
    body: "sans",
  },
];

export function getPreset(id: string | undefined | null): ThemePreset | null {
  if (!id) return null;
  return THEME_PRESETS.find((p) => p.id === id) ?? null;
}
