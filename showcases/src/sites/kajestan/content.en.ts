/* content.en.ts — All copy and data for Kajestan Boutique Lodge (English edition).
 * Content lives only here; JSX reads its text from this file. */

export const brand = {
  name: "Kajestan Boutique Lodge",
  short: "Kajestan",
  tagline:
    "Twelve wooden rooms in the heart of a pine forest, three kilometres from the sea; Namak Abrud, Mazandaran",
  since: 2022,
};

export const nav = [
  { href: "/en/kajestan/", label: "Home" },
  { href: "/en/kajestan/rooms/", label: "Rooms" },
  { href: "/en/kajestan/amenities/", label: "Amenities" },
  { href: "/en/kajestan/gallery/", label: "Gallery" },
  { href: "/en/kajestan/contact/", label: "Contact" },
];

export const reserveHref = "/en/kajestan/reserve/";

/** Latin-digit Toman formatter, used everywhere the Persian site uses toman(). */
export const tomanEn = (n: number) => n.toLocaleString("en-US") + " Toman";

export const hero = {
  kicker: "Namak Abrud, Mazandaran — a pine forest",
  title: ["Twelve wooden rooms,", "between the pines and the fog"],
  lead:
    "A small lodge built of local timber, three kilometres from the sea. Breakfast with village bread, a shared fire in the lobby, and Wi-Fi only there — on purpose.",
  meta: ["12 rooms and suites", "3 km to the beach", "Built from local timber"],
  image: {
    src: "/img/kajestan/hero-forest.webp",
    alt: "Pine forest in morning fog, seen from the Kajestan lodge terrace",
  },
  caption: "The Kajestan forest road, 7 in the morning",
};

export type Stat = { n: number; label: string };

export const stats: Stat[] = [
  { n: 12, label: "Rooms and suites" },
  { n: 9, label: "Kilometres of forest walking trails" },
  { n: 320, label: "Books in the lobby library" },
];

export const intro = {
  title: "A house built for staying, not for passing through",
  paragraphs: [
    "Two Chalusi families built Kajestan in 2022, from pine trunks felled in the same forest and by the hands of master craftsmen from the villages nearby. The rooms keep things simple: one comfortable bed, one large window facing the trees, and enough quiet to hear the rain land on the roof.",
    "This is not a hotel with a brass gate and a concierge; it is a hospitable house that opens in the morning to the smell of fresh village bread and ends the evening by the lobby fire. If you want a marble lobby and nightly turndown, the city has better places; if you want a few nights away from the news, your room is ready.",
  ],
};

export type Room = {
  id: string;
  slug: string;
  name: string;
  summary: string;
  price: number;
  priceLabel: string;
  capacity: number;
  size: string;
  bed: string;
  view: string;
  image: { src: string; alt: string; width: number; height: number };
  features: string[];
  story: string[];
  gallery: Array<{ src: string; alt: string; caption?: string }>;
  hasDetail: boolean;
};

export const rooms: Room[] = [
  {
    id: "otagh-atr",
    slug: "/en/kajestan/rooms/otagh-atr/",
    name: "Atr Room",
    summary:
      "A room named for a scent: a floor-to-ceiling window over dense pines, and a walnut bed made by a local master carpenter.",
    price: 2450000,
    priceLabel: "From 2,450,000 Toman per night",
    capacity: 2,
    size: "28 m²",
    bed: "One wooden double bed",
    view: "pine forest",
    image: {
      src: "/img/kajestan/room-atr.webp",
      alt: "The Atr Room with a large window facing the pine forest",
      width: 900,
      height: 514,
    },
    features: [
      "Floor-to-ceiling window over the forest",
      "A small wooden balcony",
      "Stone bathroom with brass fittings",
      "Vintage radio with an FM tuner",
    ],
    story: [
      "Atr means fragrance — the old Persian word for the scent of myrtle. We gave the room this name for the smell of pine that reaches it before the tea does, the moment the window opens in the morning. The walnut double bed was made by a master carpenter from the village of Kazem Kola, and the bedding is naturally dyed cotton.",
      "The stone bathroom has brass fittings, the timber ceiling sits low and cosy, and the little balcony holds exactly two cups of tea and the sound of the trees. The room is made up for two; we do not add extra beds.",
    ],
    gallery: [
      {
        src: "/img/kajestan/room-atr.webp",
        alt: "The Atr Room with a wooden bed and a floor-to-ceiling window",
        caption: "The Atr Room — walnut bed, facing the forest",
      },
      {
        src: "/img/kajestan/terrace.webp",
        alt: "The shared wooden terrace facing the forest",
        caption: "The shared wooden terrace, two minutes from the room",
      },
      {
        src: "/img/kajestan/breakfast.webp",
        alt: "Village breakfast spread with fresh bread",
        caption: "Village breakfast — in-room service on request",
      },
    ],
    hasDetail: true,
  },
  {
    id: "otagh-dorrahe-baran",
    slug: "/en/kajestan/rooms/otagh-dorrahe-baran/",
    name: "Rainfork Room",
    summary:
      "A larger room right where the forest road forks in two: one way towards the sea, the other into the heart of the woods.",
    price: 3200000,
    priceLabel: "From 3,200,000 Toman per night",
    capacity: 3,
    size: "34 m²",
    bed: "One double bed and one single",
    view: "the forest road and the sea",
    image: {
      src: "/img/kajestan/room-baran.webp",
      alt: "The Rainfork Room with a wooden bed and a forest view",
      width: 900,
      height: 514,
    },
    features: [
      "Double-glazed window facing the road fork",
      "A small private fireplace",
      "A wooden armchair by the window",
      "Well suited to a couple with a child",
    ],
    story: [
      "Right where the lodge stands, the forest road splits in two: one branch runs gently down to the sea, the other disappears into the heart of the woods. The Rainfork Room faces that crossing, and its guests usually know which way their morning will go before breakfast is over.",
      "On rainy nights, the sound of rain on the room's wooden roof stays with you until morning; the windows are double-glazed and the room keeps its warmth. The single bed is for a child or a third guest — no extra-bed charge on regular nights.",
    ],
    gallery: [
      {
        src: "/img/kajestan/room-baran.webp",
        alt: "The Rainfork Room with a double-glazed window facing the woods",
        caption: "The Rainfork Room — facing the fork of two paths",
      },
      {
        src: "/img/kajestan/lobby.webp",
        alt: "The wooden lobby with its shared fireplace",
        caption: "The lobby's shared fire, a few steps from the room",
      },
      {
        src: "/img/kajestan/hero-forest.webp",
        alt: "The Kajestan forest road in fog",
        caption: "The forest fork, just outside the window",
      },
    ],
    hasDetail: true,
  },
  {
    id: "otagh-mahtab",
    slug: "",
    name: "Moonlight Room",
    summary:
      "A quiet room at the end of the east wing, with a shared wooden terrace where guests linger on clear nights to watch the moon.",
    price: 2870000,
    priceLabel: "From 2,870,000 Toman per night",
    capacity: 2,
    size: "26 m²",
    bed: "One double bed",
    view: "the shared terrace and the forest",
    image: {
      src: "/img/kajestan/terrace.webp",
      alt: "The wooden terrace facing the pine forest",
      width: 900,
      height: 675,
    },
    features: ["Shared wooden terrace", "Sloped timber ceiling", "Tea maker with local herbal blends"],
    story: [],
    gallery: [],
    hasDetail: false,
  },
  {
    id: "suite-shamineh",
    slug: "",
    name: "Fireplace Suite",
    summary:
      "The lodge's largest space: a sitting room with its own fireplace and two bedrooms, made for families of four.",
    price: 4100000,
    priceLabel: "From 4,100,000 Toman per night",
    capacity: 4,
    size: "46 m²",
    bed: "Two double beds in two bedrooms",
    view: "the inner courtyard and the wood store",
    image: {
      src: "/img/kajestan/lobby.webp",
      alt: "A wooden sitting room with a fireplace",
      width: 900,
      height: 675,
    },
    features: [
      "Private fireplace with free firewood",
      "A television — the only one in the lodge",
      "A compact kitchen with a fridge",
    ],
    story: [],
    gallery: [],
    hasDetail: false,
  },
];

export const quote = {
  text: "I woke at midnight; the rain on the wooden roof had a sound I hadn't heard in the city for years. Breakfast stayed on the table until late, and nobody hurried.",
  cite: "Parisa and Kaveh, guests in March 2025",
};

export type AmenityTab = {
  id: string;
  label: string;
  teaser: string;
  image: { src: string; alt: string; width: number; height: number };
  hours: Array<[string, string]>;
  text: string;
};

export const amenities: AmenityTab[] = [
  {
    id: "restoran",
    label: "Restaurant",
    teaser: "Village breakfast every day; dinner in two sittings, reserved from the afternoon.",
    image: {
      src: "/img/kajestan/breakfast.webp",
      alt: "A village breakfast spread on a wooden table",
      width: 900,
      height: 675,
    },
    hours: [
      ["Breakfast", "8:00–10:30"],
      ["Dinner", "20:00–22:30"],
    ],
    text:
      "Our kitchen is small and the menu changes with the seasons, built on produce from the surrounding villages. Breakfast is village bread, farm cheese and rice from the lodge's own paddy; reserve dinner at reception from the afternoon on, because we serve only two sittings.",
  },
  {
    id: "spa",
    label: "Spa",
    teaser: "A wooden dry sauna, a small indoor pool and two massage rooms.",
    image: {
      src: "/img/kajestan/spa.webp",
      alt: "The lodge's wooden dry sauna",
      width: 900,
      height: 675,
    },
    hours: [
      ["Sauna and small pool", "15:00–22:00"],
      ["Massage rooms", "By reservation, one day ahead"],
    ],
    text:
      "A wooden dry sauna, a small indoor pool and two treatment rooms with a local therapist. Sessions run 45 minutes; arrange it a day before arrival and the hour is yours, otherwise we follow the public timetable.",
  },
  {
    id: "tabiat",
    label: "Nature trails",
    teaser: "Nine kilometres of walking paths through the forest, mapped by hand.",
    image: {
      src: "/img/kajestan/hero-forest.webp",
      alt: "A walking path through the pine forest",
      width: 1344,
      height: 768,
    },
    hours: [
      ["Walking trails", "8:00–17:00"],
      ["Local guide", "Arranged at reception"],
    ],
    text:
      "Nine kilometres of paths through the same pine forest, with our hand-drawn maps at reception. For the longer route from the beach up to the ridge, a guide comes up from the village; collect the trail key from reception and don't walk alone after sunset.",
  },
  {
    id: "ketabkhaneh",
    label: "Library",
    teaser: "A lobby with a fire and more than 300 Persian books, free for guests to borrow.",
    image: {
      src: "/img/kajestan/lobby.webp",
      alt: "A bookshelf and the lobby fireplace",
      width: 900,
      height: 675,
    },
    hours: [
      ["Lobby and library", "9:00–24:00 daily"],
      ["Coffee and infusions", "Self-serve"],
    ],
    text:
      "A lobby with a fireplace and more than 300 books in Persian, from classical poetry to recent novels — most of them gifts from earlier guests. Books are borrowed and go back to the shelf before you leave; the backgammon board and the drip coffee are exactly where they were.",
  },
];

export const seasonNote =
  "Nights between 10 and 15 March and the four Nowruz nights of 21–24 March are charged at the peak-season rate, with a ×1.35 multiplier.";

export const reserveCopy = {
  title: "Reserve a room",
  lead: "Pick a room, choose two dates, and tell us who's coming; we take care of the rest. This is a demo reservation — nothing will be charged.",
  steps: ["Room", "Check-in and check-out", "Guest details"],
  checkinLabel: "Check-in date",
  checkoutLabel: "Check-out date",
  guestsLabel: "Guests",
  nameField: "Full name",
  phoneField: "Mobile number",
  emailField: "Email",
  noteField: "Anything we should know",
  noteHint: "A late arrival, an anniversary, or something you don't eat — tell us here.",
  submitLabel: "Confirm reservation",
  myBookingsTitle: "My reservations",
  cancelLabel: "Cancel reservation",
  emptySummary: "No room selected yet",
  perNightLabel: "Nightly rate (regular season)",
  nightsLabel: "Nights",
  peakLabel: "Peak-season nights (×1.35)",
  totalLabel: "Reservation total",
  confirmTitle: "Your reservation is confirmed",
  confirmNote:
    "Give your reservation code at reception when you arrive. To cancel, use the list under My reservations.",
};

export type PolicyItem = { id: string; title: string; text: string };

export const policies: PolicyItem[] = [
  {
    id: "vurud",
    title: "Check-in and check-out",
    text:
      "Rooms are ready from 14:00 and we ask guests to check out by 12:00. If you arrive earlier in the day, we'll keep your bags at reception and the lobby tea is on us.",
  },
  {
    id: "kansel",
    title: "Cancelling or changing a reservation",
    text:
      "Cancel three or more days before your arrival date and there is no charge; inside three days, one night is billed. Date changes are free up to twice, subject to availability.",
  },
  {
    id: "kudakan",
    title: "Children",
    text:
      "Children under six stay free and don't get a separate bed. For ages six to twelve, we charge half the nightly rate; mention it in the notes when you book.",
  },
  {
    id: "nadari",
    title: "Things we deliberately don't have",
    text:
      "Wi-Fi works in the lobby only, and the only television is in the Fireplace Suite — a decision of the house, not a cost-saving. In return, every room has a vintage radio and the firewood is free.",
  },
];

export const contact = {
  address: "Mazandaran, Namak Abrud, end of the Kajestan forest road, km 3",
  phone: "011-44263310",
  mobile: "0911-3452760",
  email: "stay@kajestan.ir",
  reception: "Reception staffed round the clock; rooms are ready from 14:00",
  routes: [
    {
      title: "From Tehran",
      text:
        "Take the Chalus road; after the second tunnel, exit at Namak Abrud. About 160 km and three hours of driving; the last three kilometres are the lodge's own asphalt forest road.",
    },
    {
      title: "From Sari",
      text:
        "Follow the coastal road towards Chalus, about 85 km and an hour and a half; from Namak Abrud's main square, follow the signs for the pine forest.",
    },
    {
      title: "By train",
      text:
        "Ride to Chalus station; with a day's notice, reception sends the lodge car to meet you there. The same applies on your way back.",
    },
  ],
  mapNote:
    "No postal code is registered; set your navigation to Kajestan Forest Road so you don't get lost in the Namak Abrud gorge.",
};

export const galleryCats = ["All", "Nature", "Rooms", "Spaces", "Table"] as const;

export type GalleryPhoto = { src: string; alt: string; caption: string; cat: (typeof galleryCats)[number] };

export const galleryPhotos: GalleryPhoto[] = [
  {
    src: "/img/kajestan/hero-forest.webp",
    alt: "Pine forest in morning fog",
    caption: "The forest road, 7 a.m.",
    cat: "Nature",
  },
  {
    src: "/img/kajestan/terrace.webp",
    alt: "The wooden terrace facing the forest",
    caption: "The east terrace, autumn evenings",
    cat: "Spaces",
  },
  {
    src: "/img/kajestan/room-atr.webp",
    alt: "The Atr Room with its wooden bed",
    caption: "The Atr Room, the walnut bed",
    cat: "Rooms",
  },
  {
    src: "/img/kajestan/room-baran.webp",
    alt: "The Rainfork Room",
    caption: "The Rainfork Room",
    cat: "Rooms",
  },
  {
    src: "/img/kajestan/breakfast.webp",
    alt: "A village breakfast spread",
    caption: "Village breakfast, 8:30",
    cat: "Table",
  },
  {
    src: "/img/kajestan/spa.webp",
    alt: "The wooden dry sauna",
    caption: "The wooden dry sauna",
    cat: "Spaces",
  },
  {
    src: "/img/kajestan/lobby.webp",
    alt: "The lobby with a fireplace and library",
    caption: "The lobby and its shared fire",
    cat: "Spaces",
  },
];

export const pageMetaMap = {
  home: {
    title: "Kajestan Boutique Lodge — 12 rooms in the heart of a pine forest, Namak Abrud",
    description:
      "A twelve-room boutique lodge in the pine woods of Namak Abrud; local timber, village breakfast, a lobby fire and forest walking trails.",
  },
  rooms: {
    title: "Rooms — Kajestan Boutique Lodge",
    description:
      "Four rooms and suites for two to four guests; nightly rates in Toman with the peak-season rate clearly marked.",
  },
  atr: {
    title: "Atr Room — Kajestan Boutique Lodge",
    description:
      "A room for two with a floor-to-ceiling window over the pine forest, a walnut bed and a stone bathroom.",
  },
  baran: {
    title: "Rainfork Room — Kajestan Boutique Lodge",
    description:
      "A three-guest room where the forest road forks; a small fireplace and the sound of rain on a wooden roof.",
  },
  amenities: {
    title: "Amenities — Kajestan Boutique Lodge",
    description:
      "A restaurant with village breakfast, a spa and wooden sauna, nature trails and the lobby library; with opening hours.",
  },
  gallery: {
    title: "Gallery — Kajestan Boutique Lodge",
    description:
      "Photos of the pine forest, the rooms, the shared spaces and the breakfast table at Kajestan Boutique Lodge.",
  },
  reserve: {
    title: "Reserve — Kajestan Boutique Lodge",
    description:
      "Demo room booking: choose a room, set check-in and check-out, nights and seasonal rates calculated, and a reservation code.",
  },
  contact: {
    title: "Contact — Kajestan Boutique Lodge",
    description:
      "Address, reception numbers and directions from Tehran and Sari to Kajestan Boutique Lodge in Namak Abrud.",
  },
} as const;
