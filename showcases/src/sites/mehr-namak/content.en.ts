/* content.en.ts — every user-visible string and datum for the English (LTR)
 * edition of the Mehr o Namak restaurant demo.
 * All content lives here; the EN JSX reads its copy from this file.
 * Structural parity with content.ts: same export names and shapes, translated
 * copy. Slugs (kabab-torsh, desser-zafarani), route segments (/en/mehr-namak/...),
 * image paths, numeric prices, phone numbers and emails are unchanged. */

export const brand = {
  name: "Mehr o Namak Restaurant",
  short: "Mehr o Namak",
  tagline: "An old house in Sarcheshmeh; a short menu from grandma's notebook",
  since: "1973",
  intro:
    "An old house in central Tehran, now a traditional-modern restaurant; a short menu of eighteen dishes, lifted straight from grandma's handwritten notebook.",
};

export const nav = [
  { href: "/en/mehr-namak/menu/", label: "Menu" },
  { href: "/en/mehr-namak/reserve/", label: "Book a Table" },
  { href: "/en/mehr-namak/branches/", label: "Branches" },
  { href: "/en/mehr-namak/story/", label: "Our Story" },
  { href: "/en/mehr-namak/contact/", label: "Contact" },
];

/* ---------- price formatting (server-safe) ---------- */

export const tomanEn = (n: number) => n.toLocaleString("en-US") + " Toman";

/* Legacy helper name kept for structural parity with content.ts. */
export function faPrice(n: number): string {
  return tomanEn(n);
}

/* ---------- home ---------- */

export const hero = {
  title: ["A short menu,", "a warm kitchen."],
  lead:
    "Mehr o Namak is an old house in Sarcheshmeh, now a traditional-modern restaurant with eighteen standing dishes and one Saturday dish. It is for families and groups of friends who want an unhurried table, not a long list.",
  meta: ["Two branches in Tehran", "18 dishes on the menu", "Open since 1973"],
  image: {
    src: "/img/mehrn/hero-salon.webp",
    alt: "The main dining room of Mehr o Namak, with wooden tables and a brick wall",
    width: 1344,
    height: 768,
  },
  caption: "The Sarcheshmeh house dining room",
  note: "Today: Sour Kebab — Kebab-e Torsh and the Saffron Dessert",
  buttons: [
    { href: "/en/mehr-namak/menu/", label: "See the menu", kind: "solid" as const },
    { href: "/en/mehr-namak/reserve/", label: "Book a table", kind: "line" as const },
  ],
};

export const saturdayDish = {
  label: "This week's Saturday dish",
  name: "Ghormeh Sabzi with Meymeh lamb",
  note: "Saturday lunch only, while it lasts",
  extra: "A family-style half portion is available too",
};

export const homePreviewIds = ["mirza", "kabab-torsh", "jojeh", "gheymeh", "desser-zafarani", "damnoosh"];

export const storyTeaser = {
  title: "A notebook of crossed-out office forms",
  text:
    "Bibi Mahri wrote her recipes on the back of crossed-out office paperwork; the same notebook still sits behind the counter, and every week the menu is printed from it.",
  href: "/en/mehr-namak/story/",
  image: { src: "/img/mehrn/menu-paper.webp", alt: "A handwritten recipe notebook lying open on a wooden table", width: 900, height: 675 },
};

export const reserveTeaser = {
  title: "Want a table for Saturday night?",
  text:
    "Pick the day and the hour; your reservation code is issued right there. For groups larger than eight, the phone is faster.",
  cta: "Book a table",
  href: "/en/mehr-namak/reserve/",
};

/* ---------- menu ---------- */

export type DishCat = "Starters" | "Mains" | "Desserts" | "Drinks";

export const menuCats: DishCat[] = ["Starters", "Mains", "Desserts", "Drinks"];

export type Dish = {
  id: string;
  name: string;
  desc: string;
  price: number;
  cat: DishCat;
  badge?: "Spicy" | "Nuts";
  href?: string;
};

export const dishes: Dish[] = [
  { id: "mast-khiar", name: "Cucumber–Mint Yogurt (Mast-o-Khiar)", desc: "Strained local yogurt, cucumber, fresh walnuts and edible flowers", price: 95000, cat: "Starters", badge: "Nuts" },
  { id: "mirza", name: "Mirza Ghasemi", desc: "Charcoal-smoked aubergine with garlic and tomato, alongside warm sangak bread", price: 110000, cat: "Starters", badge: "Spicy" },
  { id: "kashk-bademjan", name: "Warm Kashk-e Bademjan", desc: "Whey, sizzled mint and crisp fried onion, with a piece of dark, crackling bread", price: 98000, cat: "Starters" },
  { id: "zeytoun", name: "Zeytoun Parvardeh", desc: "Northern olives stoned and stuffed with walnuts, pomegranate paste and mountain herbs", price: 88000, cat: "Starters", badge: "Nuts" },

  { id: "kabab-torsh", name: "Sour Kebab — Kebab-e Torsh", desc: "Gilak beef with stone-ground walnuts and sour pomegranate paste, over slow-steamed rice", price: 320000, cat: "Mains", badge: "Nuts", href: "/en/mehr-namak/menu/kabab-torsh/" },
  { id: "jojeh", name: "Saffron Chicken over Charcoal (Jujeh)", desc: "Chicken marinated in saffron and lime juice, on the bone, grilled over charcoal", price: 245000, cat: "Mains" },
  { id: "dolmeh", name: "Vine-Leaf Dolmeh", desc: "Fresh vine leaves wrapped around minced beef and aromatic herbs, with a peppery bite", price: 210000, cat: "Mains", badge: "Spicy" },
  { id: "gheymeh", name: "House Gheymeh", desc: "Red beans, beef and dried lime; from page one of the notebook", price: 225000, cat: "Mains" },
  { id: "mahi", name: "Gilaki Sour Fish", desc: "Fresh trout in walnut-and-pomegranate sauce with local herbs", price: 285000, cat: "Mains" },
  { id: "kato", name: "Gilaki Kato (Rice Cake)", desc: "A saffron-tinted rice cake studded with raisins and crushed walnuts", price: 195000, cat: "Mains", badge: "Nuts" },

  { id: "desser-zafarani", name: "Saffron Dessert", desc: "Shiresht grape syrup and Qaenat saffron, with clotted cream and hand-crushed pistachios", price: 145000, cat: "Desserts", badge: "Nuts", href: "/en/mehr-namak/menu/desser-zafarani/" },
  { id: "sholeh", name: "Sholeh Zard with Rosewater", desc: "Slow-thickened rice pudding with Qasran rosewater and cinnamon on top", price: 98000, cat: "Desserts" },
  { id: "faloude", name: "Shirazi Faloodeh", desc: "Served with a rosy lime syrup and freshly squeezed lime", price: 125000, cat: "Desserts" },
  { id: "halva", name: "Warm Tahini Halva", desc: "Kahnuj tahini with date syrup, beside toasted bread", price: 112000, cat: "Desserts" },

  { id: "damnoosh", name: "Thyme & Borage Infusion", desc: "With mountain honey and a dried lime", price: 85000, cat: "Drinks" },
  { id: "ablimoo", name: "House Cold Lime Cordial", desc: "Two-year aged lime cordial with dried mint and old-fashioned block ice", price: 90000, cat: "Drinks" },
  { id: "doogh", name: "Minted Doogh", desc: "Local yogurt drink with rose and mint; lightly sparkling", price: 95000, cat: "Drinks" },
  { id: "khakshir", name: "Khakshir & Lemon Cooler", desc: "Cleared khakshir seeds with fresh lime and a touch of rosewater", price: 85000, cat: "Drinks" },
];

export const menuNote =
  "Prices are in Toman and revisited every season; the Saturday dish is announced separately on the very same notebook.";

/* ---------- signature dishes ---------- */

export type Signature = {
  slug: "kabab-torsh" | "desser-zafarani";
  name: string;
  eyebrow: string;
  price: number;
  badge: "Spicy" | "Nuts";
  img: { src: string; alt: string; caption: string };
  lead: string;
  story: string[];
  specs: Array<[string, string]>;
  other: { href: string; label: string };
};

export const signatures: Record<Signature["slug"], Signature> = {
  "kabab-torsh": {
    slug: "kabab-torsh",
    name: "Sour Kebab — Kebab-e Torsh",
    eyebrow: "Our signature dish",
    price: 320000,
    badge: "Nuts",
    img: {
      src: "/img/mehrn/dish-kabab-torsh.webp",
      alt: "Sour Kebab with walnuts and pomegranate paste over Persian rice",
      caption: "Sour Kebab, served the Sarcheshmeh way",
    },
    lead: "In Bibi's notebook it is written as “the sour of Nowruz night”; this is the table version of that recipe, with walnuts ground this week and sour pomegranate paste from Tarem.",
    story: [
      "In Gilan, the sour is cooked for Nowruz — a dish that has to rest ahead of time so it settles properly. We fold fresh beef with ground walnuts and pomegranate paste, and just as Bibi wrote, “we wait for the sour to become a good sour.”",
      "The walnuts are cracked the day before and ground in a mortar — never bought pre-ground. The pomegranate paste comes from a family in Tarem who has worked with us for twenty years, and the sourness of the dish comes from our own grape vinegar, not industrial lime juice.",
      "Our suggestion: with steamed Persian rice and a spoonful of local butter. If you like heat, order the Zeytoun Parvardeh alongside; the chef will add an extra handful of walnuts.",
    ],
    specs: [
      ["Category", "Mains"],
      ["Badge", "Nuts (walnut)"],
      ["Cooking time", "About 40 minutes after ordering"],
      ["Main ingredients", "Beef, walnuts, Tarem pomegranate paste"],
      ["Served with", "Steamed Persian rice and local butter"],
      ["Source", "Grandma's notebook, page 12"],
    ],
    other: { href: "/en/mehr-namak/menu/desser-zafarani/", label: "Our signature dessert: Saffron Dessert" },
  },
  "desser-zafarani": {
    slug: "desser-zafarani",
    name: "Saffron Dessert",
    eyebrow: "Our signature dessert",
    price: 145000,
    badge: "Nuts",
    img: {
      src: "/img/mehrn/dish-zafarani.webp",
      alt: "Saffron Dessert with cream and hand-crushed pistachios in a glass bowl",
      caption: "Saffron Dessert, the recipe of the house's summers",
    },
    lead: "Shiresht, Qaenat saffron and half-crushed sugar; the same dessert Bibi used to make for summer guests at home.",
    story: [
      "Bibi always said a dessert should smell like home, not like a factory. So we take the sweetness from shiresht, crush the sugar lightly and use it sparingly; after a heavy kebab, dessert should be light.",
      "Every week we grind the saffron fresh in a stone mortar. The cream comes from the dairy around the corner, and on top sits hand-crushed pistachio — never dyed slivers.",
      "To hold its perfume, the dessert rests five hours in the fridge; that is why the count is limited and it is usually gone by late afternoon.",
    ],
    specs: [
      ["Category", "Desserts"],
      ["Badge", "Nuts (pistachio)"],
      ["Resting time", "5 hours in the fridge"],
      ["Main ingredients", "Shiresht, Qaenat saffron, pistachios"],
      ["Sweetness", "Low — from shiresht"],
      ["Source", "Grandma's notebook, page 38"],
    ],
    other: { href: "/en/mehr-namak/menu/kabab-torsh/", label: "Our signature dish: Sour Kebab — Kebab-e Torsh" },
  },
};

/* ---------- branches ---------- */

export type Branch = {
  id: string;
  name: string;
  area: string;
  blurb: string;
  address: string;
  phoneDisplay: string;
  phoneTel: string;
  capacity: string;
  features: string;
  hours: Array<{ label: string; span: string; days: number[]; open: number; close: number }>;
  slots: string[];
};

export const branches: Branch[] = [
  {
    id: "sarcheshmeh",
    name: "Sarcheshmeh Branch",
    area: "The original house",
    blurb: "The same old house with a central courtyard; three small dining rooms and tables without numbers.",
    address: "Tehran, 15 Khordad St., Taher Alley, No. 14",
    phoneDisplay: "021-33971240",
    phoneTel: "02133971240",
    capacity: "Seats 60; three dining rooms and a back courtyard",
    features: "Limited parking; a small hall for gatherings of up to 20",
    hours: [
      { label: "Saturday to Wednesday", span: "noon–11 pm", days: [6, 0, 1, 2, 3], open: 720, close: 1380 },
      { label: "Thursday & Friday", span: "noon–midnight", days: [4, 5], open: 720, close: 1440 },
    ],
    slots: ["12:30", "14:00", "15:30", "17:00", "18:30", "20:00", "21:30"],
  },
  {
    id: "vanak",
    name: "Vanak Branch",
    area: "Cafe corner",
    blurb: "The quieter family cafe; house breakfast, Saffron Dessert and the day's drip coffee.",
    address: "Tehran, Vanak, Niloufar Alley, No. 7",
    phoneDisplay: "021-88773012",
    phoneTel: "02188773012",
    capacity: "Seats 35; one dining room and a window perch",
    features: "Breakfast until noon; power sockets for laptops",
    hours: [
      { label: "Every day", span: "9 am–11 pm", days: [0, 1, 2, 3, 4, 5, 6], open: 540, close: 1380 },
    ],
    slots: ["10:00", "11:30", "13:00", "15:00", "17:00", "19:00", "20:30"],
  },
];

/* ---------- the three-generation story ---------- */

export const storyGenerations = [
  {
    era: "1973 – 1990",
    num: "01",
    title: "Bibi Mahri and the notebook",
    text:
      "The Sarcheshmeh house was the family home from 1973. Bibi Mahri wrote her recipes on the back of crossed-out office forms — short and without detours, like today's menu. All eighteen dishes come from that notebook, and not one has been boldly changed.",
  },
  {
    era: "2015",
    num: "02",
    title: "The house becomes a restaurant",
    text:
      "Kambiz, the middle son, and his wife Mahnaz turned the house into a nine-table restaurant — same walls, same old flooring. They took the name from Bibi's usual saying: “Every meal needs mehr — kindness — and salt.” The Saturday dish started that same year.",
  },
  {
    era: "2023",
    num: "03",
    title: "The Vanak cafe and the third generation",
    text:
      "The grandchildren, Delsa and Arash, opened the Vanak branch: house breakfast, Saffron Dessert and drip coffee. The menu is still the notebook; only the mornings run slower.",
  },
];

export const storyQuote = {
  text: "Every meal needs mehr — kindness — and salt.",
  cite: "Bibi Mahri, the notebook's lifelong keeper",
};

export const storyImages = [
  { src: "/img/mehrn/menu-paper.webp", alt: "A handwritten recipe notebook lying open", caption: "Bibi's notebook, page 12" },
  { src: "/img/mehrn/interior-cafe.webp", alt: "The window perch of the Vanak branch cafe", caption: "The Vanak branch window perch" },
];

/* ---------- contact ---------- */

export const contact = {
  email: "salam@mehr-namak.ir",
  topics: ["Group bookings and get-togethers", "Family occasions — anniversaries, birthdays", "Take-away orders for the Saturday dish", "Complaints and suggestions", "Other"],
  note: "For a quick reservation, the branch phone is faster. We read messages once a day and usually answer within a day.",
};

/* ---------- metadata ---------- */

export const pageMetaMap = {
  home: {
    title: "A Short Menu, a Warm Kitchen",
    description: "Mehr o Namak, a traditional-modern restaurant in Sarcheshmeh, Tehran; an eighteen-dish menu from grandma's notebook, the Saturday dish and two branches.",
  },
  menu: {
    title: "The Menu — 18 Dishes from Grandma's Notebook",
    description: "The short menu of Mehr o Namak with starters, mains, desserts and drinks; live search with spicy and nuts badges.",
  },
  kabab: {
    title: "Sour Kebab — Kebab-e Torsh, Our Signature Dish",
    description: "The story of Mehr o Namak's Sour Kebab; Gilak beef, stone-ground walnuts and Tarem pomegranate paste.",
  },
  zafarani: {
    title: "Saffron Dessert, Our Signature Dessert",
    description: "The story of Mehr o Namak's Saffron Dessert; shiresht, Qaenat saffron and hand-crushed pistachios.",
  },
  reserve: {
    title: "Book a Table",
    description: "Book a table at Mehr o Namak; choose the day, the hour and the party size with an instant reservation code.",
  },
  branches: {
    title: "Branches & Opening Hours",
    description: "The two branches of Mehr o Namak in Tehran; the original Sarcheshmeh house and the Vanak cafe, with opening hours and a live open/closed badge.",
  },
  story: {
    title: "A Three-Generation Story",
    description: "From Bibi Mahri's notebook to Mehr o Namak and the Vanak cafe; a story told in three generations.",
  },
  contact: {
    title: "Contact & Messages",
    description: "How to reach Mehr o Namak, and the message form for group bookings, family occasions and suggestions.",
  },
} as const;
