"use client";

/* Site-specific client components for the English edition of the Avijeh
 * clothing atelier. Mirrors components.tsx: identical logic, translated copy.
 * Cart state lives in a context (localStorage: "avijeh.cart"); the drawer,
 * /en/avijeh/cart page and /en/avijeh/checkout all read/write the same state. */

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Menu, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { DemoFooter, Field, isEmail, Lightbox, useLocalStorage, cn } from "@/lib/ui";
import { makeCode } from "@/lib/demo";
import {
  brand,
  nav,
  products,
  categories,
  colorCatalog,
  promoCode,
  cities,
  shippingOptions,
  priceFa,
  faPrice,
  tomanEn,
  productBySlug,
  newsletter,
  contactPage,
  type Product,
  type ShippingOption,
} from "./content.en";

/* Plain Latin digits (replaces the Persian-digit helpers from "@/lib/demo"). */
const enNum = (n: number): string => n.toLocaleString("en-US");

/* ================= cart context ================= */

export type CartLine = {
  slug: string;
  name: string;
  price: number;
  size: string;
  color: string;
  image: string;
  qty: number;
};

const lineKey = (l: { slug: string; size: string; color: string }) =>
  `${l.slug}__${l.size}__${l.color}`;

type CartApi = {
  lines: CartLine[];
  ready: boolean;
  count: number;
  subtotal: number;
  add: (l: Omit<CartLine, "qty">, qty?: number) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  promo: string | null;
  promoPercent: number;
  applyPromo: (code: string) => boolean;
  removePromo: () => void;
  discount: number;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
};

const CartCtx = createContext<CartApi | null>(null);

export function useCart(): CartApi {
  const ctx = useContext(CartCtx);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);
  const [promo, setPromo] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useLayoutEffect(() => {
    try {
      const raw = window.localStorage.getItem("avijeh.cart");
      if (raw) setLines((JSON.parse(raw) as CartLine[]).filter((l) => l && l.qty > 0));
      const p = window.localStorage.getItem("avijeh.promo");
      if (p === promoCode.code) setPromo(p);
    } catch {
      /* ignore */
    }
    setReady(true);
  }, []);

  useLayoutEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem("avijeh.cart", JSON.stringify(lines));
    } catch {
      /* ignore */
    }
  }, [lines, ready]);

  const add: CartApi["add"] = (l, qty = 1) => {
    const k = lineKey(l);
    setLines((prev) => {
      const hit = prev.find((x) => lineKey(x) === k);
      if (hit) return prev.map((x) => (lineKey(x) === k ? { ...x, qty: Math.min(x.qty + qty, 20) } : x));
      return [...prev, { ...l, qty }];
    });
  };

  const setQty: CartApi["setQty"] = (key, qty) => {
    if (qty <= 0) return remove(key);
    setLines((prev) => prev.map((x) => (lineKey(x) === key ? { ...x, qty: Math.min(qty, 20) } : x)));
  };

  const remove: CartApi["remove"] = (key) => setLines((prev) => prev.filter((x) => lineKey(x) !== key));

  const clear = () => setLines([]);

  const applyPromo = (code: string) => {
    const c = code.trim().toUpperCase();
    if (c === promoCode.code) {
      setPromo(c);
      try {
        window.localStorage.setItem("avijeh.promo", c);
      } catch {
        /* ignore */
      }
      return true;
    }
    return false;
  };

  const removePromo = () => {
    setPromo(null);
    try {
      window.localStorage.removeItem("avijeh.promo");
    } catch {
      /* ignore */
    }
  };

  const count = useMemo(() => lines.reduce((s, l) => s + l.qty, 0), [lines]);
  const subtotal = useMemo(() => lines.reduce((s, l) => s + l.qty * l.price, 0), [lines]);
  const promoPercent = promo === promoCode.code ? promoCode.percent : 0;
  const discount = Math.round((subtotal * promoPercent) / 100);

  /* Esc + body lock while drawer is open */
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [drawerOpen]);

  const api: CartApi = {
    lines,
    ready,
    count,
    subtotal,
    add,
    setQty,
    remove,
    clear,
    promo,
    promoPercent,
    applyPromo,
    removePromo,
    discount,
    drawerOpen,
    openDrawer: () => setDrawerOpen(true),
    closeDrawer: () => setDrawerOpen(false),
  };

  return (
    <CartCtx.Provider value={api}>
      {children}
      <CartDrawer />
    </CartCtx.Provider>
  );
}

/* ================= shared bits ================= */

function QtyStepper({
  value,
  onInc,
  onDec,
  name,
}: {
  value: number;
  onInc: () => void;
  onDec: () => void;
  name: string;
}) {
  return (
    <span className="qty">
      <button
        type="button"
        className="qbtn"
        onClick={onInc}
        aria-label={`Increase quantity of ${name}`}
      >
        <Plus size={14} aria-hidden="true" />
      </button>
      <span className="qnum" aria-live="polite">
        {enNum(value)}
      </span>
      <button
        type="button"
        className="qbtn"
        onClick={onDec}
        aria-label={`Decrease quantity of ${name}`}
      >
        <Minus size={14} aria-hidden="true" />
      </button>
    </span>
  );
}

function CartLinesList({ compact }: { compact?: boolean }) {
  const { lines, setQty, remove } = useCart();
  return (
    <>
      {lines.map((l) => {
        const k = lineKey(l);
        const href = productBySlug(l.slug)?.href;
        const name = href ? (
          <Link href={href} className={compact ? "d-line-name" : "cart-line-name"}>
            {l.name}
          </Link>
        ) : (
          <span className={compact ? "d-line-name" : "cart-line-name"}>{l.name}</span>
        );
        return compact ? (
          <div className="d-line" key={k}>
            <img src={l.image} alt="" width={64} height={80} loading="lazy" />
            <div>
              {name}
              <p className="d-line-meta">
                Size {l.size} — Color {l.color}
              </p>
              <QtyStepper
                value={l.qty}
                name={l.name}
                onInc={() => setQty(k, l.qty + 1)}
                onDec={() => setQty(k, l.qty - 1)}
              />
            </div>
            <div className="d-line-side">
              <p className="d-line-total">{tomanEn(l.price * l.qty)}</p>
              <button type="button" className="d-remove" onClick={() => remove(k)}>
                <Trash2 size={12} aria-hidden="true" /> Remove
              </button>
            </div>
          </div>
        ) : (
          <div className="cart-line" key={k}>
            <img src={l.image} alt="" width={88} height={110} loading="lazy" />
            <div>
              {name}
              <p className="cart-line-meta">
                Size {l.size} — Color {l.color} — {priceFa(l.price)}
              </p>
              <div className="cart-line-actions">
                <QtyStepper
                  value={l.qty}
                  name={l.name}
                  onInc={() => setQty(k, l.qty + 1)}
                  onDec={() => setQty(k, l.qty - 1)}
                />
                <button type="button" className="d-remove" onClick={() => remove(k)}>
                  <Trash2 size={12} aria-hidden="true" /> Remove
                </button>
              </div>
            </div>
            <div className="cart-line-side">
              <p className="cart-line-total">{tomanEn(l.price * l.qty)}</p>
            </div>
          </div>
        );
      })}
    </>
  );
}

/* ================= cart drawer ================= */

function CartDrawer() {
  const { drawerOpen, closeDrawer, lines, subtotal, discount, promo } = useCart();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (drawerOpen) closeRef.current?.focus();
  }, [drawerOpen]);

  const payable = subtotal - discount;

  return (
    <>
      <div
        className={cn("drawer-overlay", drawerOpen && "show")}
        onClick={closeDrawer}
        aria-hidden="true"
      />
      <aside
        className={cn("drawer", drawerOpen && "open")}
        role="dialog"
        aria-modal="true"
        aria-label="Shopping bag"
        inert={!drawerOpen}
      >
        <header className="drawer-head">
          <h2>Shopping Bag</h2>
          <button
            ref={closeRef}
            type="button"
            className="drawer-close"
            onClick={closeDrawer}
            aria-label="Close the shopping bag"
          >
            <X size={17} aria-hidden="true" />
          </button>
        </header>
        <div className="drawer-body">
          {lines.length === 0 ? (
            <div className="drawer-empty">
              <p>Your bag is empty; the autumn shop carries 12 designs.</p>
              <Link href="/en/avijeh/shop/" className="btn btn-line" onClick={closeDrawer}>
                Browse the shop
              </Link>
            </div>
          ) : (
            <CartLinesList compact />
          )}
        </div>
        {lines.length > 0 ? (
          <footer className="drawer-foot">
            <div className="drawer-sum">
              <span>Bag total</span>
              <b>{tomanEn(payable)}</b>
            </div>
            {promo ? <p className="sum-note">Code {promo} applied — {tomanEn(discount)} off</p> : null}
            <p className="sum-note">Shipping is added at checkout.</p>
            <div style={{ display: "grid", gap: 8 }}>
              <Link href="/en/avijeh/checkout/" className="btn btn-solid btn-wide" onClick={closeDrawer}>
                Checkout
              </Link>
              <Link href="/en/avijeh/cart/" className="btn btn-line btn-wide" onClick={closeDrawer}>
                View bag
              </Link>
            </div>
          </footer>
        ) : null}
      </aside>
    </>
  );
}

/* ================= nav + footer ================= */

export function SiteNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { count, ready, openDrawer, drawerOpen } = useCart();

  const p = pathname.replace(/\/+$/, "") || "/";
  const isActive = (href: string) => {
    const h = href.replace(/\/+$/, "");
    return p === h || p.startsWith(h + "/");
  };

  return (
    <header className="topnav">
      <div className="u-container topnav-in">
        <Link href="/en/avijeh/" className="brand">
          Avijeh<span className="wm-sub">Clothing Atelier</span>
        </Link>
        <button
          type="button"
          className="burger"
          aria-expanded={open}
          aria-label="Toggle the menu"
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
        </button>
        <nav className={cn("nav-links", open && "open")} aria-label="Main menu">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={isActive(n.href) ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="nav-side">
          <button
            type="button"
            className="cart-btn"
            onClick={openDrawer}
            aria-expanded={drawerOpen}
            aria-label={`Shopping bag${ready && count > 0 ? `, ${enNum(count)} items` : ""}`}
          >
            <ShoppingBag size={18} aria-hidden="true" />
            {ready && count > 0 ? (
              <span className="cart-badge" aria-hidden="true">
                {enNum(count)}
              </span>
            ) : null}
          </button>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer>
      <div className="u-container foot-grid">
        <div>
          <p className="foot-brand">{brand.full}</p>
          <p style={{ marginTop: 8, maxWidth: "40ch" }}>{brand.tagline}</p>
          <div style={{ marginTop: 18 }}>
            <DemoFooter siteName={brand.name} lang="en" />
          </div>
        </div>
        <div>
          <p className="foot-title">Pages</p>
          {nav.map((n) => (
            <Link key={n.href} href={n.href}>
              {n.label}
            </Link>
          ))}
          <Link href="/en/avijeh/cart/">Shopping Bag</Link>
        </div>
        <div>
          <p className="foot-title">Atelier</p>
          <p style={{ padding: "3px 0" }}>{brand.address}</p>
          <a href={`tel:${brand.phone.replace(/[^\d]/g, "")}`} dir="ltr" style={{ unicodeBidi: "plaintext" }}>
            {brand.phone}
          </a>
          <a href={`mailto:${brand.email}`} dir="ltr" style={{ unicodeBidi: "plaintext" }}>
            {brand.email}
          </a>
          <p style={{ marginTop: 6, fontSize: 13 }}>{brand.hours}</p>
        </div>
      </div>
    </footer>
  );
}

/* ================= newsletter ================= */

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useLocalStorage<{ email: string } | null>("avijeh.newsletter", null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEmail(email)) {
      setError("That email address doesn’t look valid; e.g. name@site.com");
      return;
    }
    setError(null);
    setSaved({ email: email.trim() });
  };

  if (saved) {
    return (
      <div className="promo-ok" role="status" style={{ maxWidth: 420 }}>
        <span>{newsletter.okNote}</span>
      </div>
    );
  }

  return (
    <form className="nl-form" onSubmit={submit} noValidate>
      <Field label="Email" error={error ?? undefined} required>
        <input
          className="u-input"
          type="email"
          dir="ltr"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          placeholder="name@site.com"
        />
      </Field>
      <button type="submit" className="btn btn-solid" style={{ alignSelf: "end" }}>
        Subscribe
      </button>
      <p className="note-line" style={{ flexBasis: "100%" }}>
        {newsletter.demoNote}
      </p>
    </form>
  );
}

/* ================= shop: filters + grid ================= */

type SortKey = "new" | "cheap" | "expensive";

const PRICE_STEPS = [500000, 1000000, 1500000, 2000000];

export function ShopIndex() {
  const [cat, setCat] = useState<string>("All");
  const [colors, setColors] = useState<string[]>([]);
  const [minP, setMinP] = useState<number | null>(null);
  const [maxP, setMaxP] = useState<number | null>(null);
  const [sort, setSort] = useState<SortKey>("new");

  const toggleColor = (name: string) =>
    setColors((prev) => (prev.includes(name) ? prev.filter((c) => c !== name) : [...prev, name]));

  const list = useMemo(() => {
    let lo = minP;
    let hi = maxP;
    if (lo !== null && hi !== null && lo > hi) [lo, hi] = [hi, lo];
    const filtered = products.filter((p) => {
      if (cat !== "All" && p.cat !== cat) return false;
      if (colors.length > 0 && !p.colors.some((c) => colors.includes(c.name))) return false;
      if (lo !== null && p.price < lo) return false;
      if (hi !== null && p.price > hi) return false;
      return true;
    });
    const sorted = [...filtered];
    if (sort === "cheap") sorted.sort((a, b) => a.price - b.price);
    else if (sort === "expensive") sorted.sort((a, b) => b.price - a.price);
    else sorted.sort((a, b) => b.release - a.release);
    return sorted;
  }, [cat, colors, minP, maxP, sort]);

  const reset = () => {
    setCat("All");
    setColors([]);
    setMinP(null);
    setMaxP(null);
    setSort("new");
  };

  const filtersDirty = cat !== "All" || colors.length > 0 || minP !== null || maxP !== null || sort !== "new";

  return (
    <div className="u-container">
      <div className="filters">
        <div className="f-row" role="group" aria-label="Category filter">
          <span className="f-label">Category</span>
          <div className="chips">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                className="chip"
                aria-pressed={cat === c}
                onClick={() => setCat(c)}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
        <div className="f-row" role="group" aria-label="Color filter">
          <span className="f-label">Color</span>
          <div className="chips">
            {colorCatalog.map((c) => (
              <button
                key={c.name}
                type="button"
                className="chip"
                aria-pressed={colors.includes(c.name)}
                onClick={() => toggleColor(c.name)}
              >
                <span className="chip-dot" style={{ background: c.hex }} aria-hidden="true" />
                {c.name}
              </button>
            ))}
          </div>
        </div>
        <div className="f-row">
          <span className="f-label">Price</span>
          <div className="f-selects">
            <label className="visually-hidden" htmlFor="f-min">
              Minimum price
            </label>
            <select
              id="f-min"
              className="u-select"
              value={minP ?? ""}
              onChange={(e) => setMinP(e.target.value === "" ? null : Number(e.target.value))}
            >
              <option value="">From —</option>
              {PRICE_STEPS.map((v) => (
                <option key={v} value={v}>
                  {faPrice(v)} Toman
                </option>
              ))}
            </select>
            <span aria-hidden="true">to</span>
            <label className="visually-hidden" htmlFor="f-max">
              Maximum price
            </label>
            <select
              id="f-max"
              className="u-select"
              value={maxP ?? ""}
              onChange={(e) => setMaxP(e.target.value === "" ? null : Number(e.target.value))}
            >
              <option value="">Up to —</option>
              {PRICE_STEPS.map((v) => (
                <option key={v} value={v}>
                  {faPrice(v)} Toman
                </option>
              ))}
            </select>
            <label className="visually-hidden" htmlFor="f-sort">
              Sort order
            </label>
            <select
              id="f-sort"
              className="u-select"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
            >
              <option value="new">Newest</option>
              <option value="cheap">Lowest price</option>
              <option value="expensive">Highest price</option>
            </select>
            {filtersDirty ? (
              <button type="button" className="btn-quiet" onClick={reset}>
                Clear filters
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <div className="shop-count" aria-live="polite">
        <span>{enNum(list.length)} designs listed</span>
        <span>8 of the 12 autumn designs are listed here; the rest are atelier-only</span>
      </div>

      {list.length === 0 ? (
        <div className="shop-empty">
          <h3>No designs match these filters</h3>
          <p>Widen the category, color or price range — or clear all the filters.</p>
          <button type="button" className="btn btn-line" onClick={reset}>
            Clear filters
          </button>
        </div>
      ) : (
        <div className="shop-grid">
          {list.map((p) => (
            <ProductCard key={p.slug} p={p} />
          ))}
        </div>
      )}
    </div>
  );
}

function ProductCard({ p }: { p: Product }) {
  const body = (
    <>
      <span className="card-imgwrap">
        <img src={p.image} alt={p.alt} width={900} height={675} loading="lazy" />
      </span>
      <span className="card-top">
        <span>
          {p.num} — {p.cat}
        </span>
        <span>{enNum(p.remaining)} left</span>
      </span>
      <span className="card-name">
        <b>{p.name}</b>
        <span className="card-price">{priceFa(p.price)}</span>
      </span>
      <span className="card-colors">
        {p.colors.map((c) => (
          <i key={c.name} style={{ background: c.hex }} title={c.name} aria-label={c.name} />
        ))}
      </span>
      <span className="card-foot">
        <span>Fabric {Math.round((p.fabric / p.price) * 100)}% + stitching</span>
        {p.href ? <span className="go">View the design</span> : <span>Atelier only</span>}
      </span>
    </>
  );
  return p.href ? (
    <Link href={p.href} className="card">
      {body}
    </Link>
  ) : (
    <div className="card">{body}</div>
  );
}

/* ================= product detail ================= */

export function ProductView({
  p,
  gallery,
}: {
  p: Product;
  gallery: Array<{ src: string; alt: string; caption?: string }>;
}) {
  const { add, openDrawer } = useCart();
  const [size, setSize] = useState<string | null>(null);
  const [color, setColor] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ size?: string; color?: string }>({});
  const [added, setAdded] = useState(false);

  const onAdd = () => {
    const errs: { size?: string; color?: string } = {};
    if (!color) errs.color = "Choose a color.";
    if (!size && p.sizeSystem !== "one") errs.size = "Choose a size.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    add({
      slug: p.slug,
      name: p.name,
      price: p.price,
      size: size ?? p.sizes[0],
      color: color ?? p.colors[0].name,
      image: p.image,
    });
    setAdded(true);
    openDrawer();
  };

  const fabricPct = Math.round((p.fabric / p.price) * 100);
  const sewPct = 100 - fabricPct;

  return (
    <div className="u-container">
      <div className="pd-grid">
        <div>
          <Lightbox photos={gallery} />
          <p className="table-note">
            These photos were taken of the very sample we sell; click the image to zoom in.
          </p>
        </div>

        <div className="pd-panel">
          <div>
            <p className="pd-price">{priceFa(p.price)}</p>
            <p className="pd-stock">
              Season run: 120 pieces — <b>{enNum(p.remaining)} left</b>
            </p>
          </div>

          <div>
            <span className="opt-label">
              Color — <b>{color ?? "Not selected"}</b>
            </span>
            <div role="radiogroup" aria-label="Choose a color">
              <div className="swatches">
                {p.colors.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    role="radio"
                    aria-checked={color === c.name}
                    aria-label={c.name}
                    className="swatch"
                    style={{ background: c.hex }}
                    onClick={() => {
                      setColor(c.name);
                      setErrors((e) => ({ ...e, color: undefined }));
                      setAdded(false);
                    }}
                  />
                ))}
              </div>
            </div>
            {errors.color ? (
              <span className="opt-error" role="alert">
                {errors.color}
              </span>
            ) : null}
          </div>

          <div>
            <span className="opt-label">
              Size — <b>{size ?? (p.sizeSystem === "one" ? "One size" : "Not selected")}</b>
            </span>
            {p.sizeSystem === "one" ? (
              <p className="note-line">This design comes in one size; the dimensions are listed in the details table.</p>
            ) : (
              <div role="radiogroup" aria-label="Choose a size">
                <div className="sizes">
                  {p.sizes.map((s) => (
                    <button
                      key={s}
                      type="button"
                      role="radio"
                      aria-checked={size === s}
                      className="size-btn"
                      onClick={() => {
                        setSize(s);
                        setErrors((e) => ({ ...e, size: undefined }));
                        setAdded(false);
                      }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {errors.size ? (
              <span className="opt-error" role="alert">
                {errors.size}
              </span>
            ) : null}
          </div>

          <button type="button" className="btn btn-solid btn-wide" onClick={onAdd}>
            Add to bag
          </button>
          {added ? (
            <p className="note-line" role="status">
              Added to your bag; you can continue from the side panel.
            </p>
          ) : null}

          <div className="bk">
            <div className="bk-head">
              <b>Price breakdown</b>
              <span className="note-line">Fabric + stitching</span>
            </div>
            <div className="bk-row">
              <span>Fabric</span>
              <span className="bk-track">
                <span className="bk-fill" style={{ width: `${fabricPct}%`, background: "var(--accent)" }} />
              </span>
              <span className="amt">{priceFa(p.fabric)}</span>
            </div>
            <div className="bk-row">
              <span>Stitching</span>
              <span className="bk-track">
                <span className="bk-fill" style={{ width: `${sewPct}%`, background: "var(--ink)" }} />
              </span>
              <span className="amt">{priceFa(p.sew)}</span>
            </div>
            <div className="bk-total">
              <span>Final price — nothing hidden</span>
              <b>{priceFa(p.price)}</b>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ================= cart page ================= */

export function CartPageView() {
  const { lines, ready, subtotal, discount, promo, promoPercent, applyPromo, removePromo } = useCart();
  const [code, setCode] = useState("");
  const [err, setErr] = useState<string | null>(null);

  if (!ready) {
    return <div className="u-container" style={{ minHeight: "40dvh" }} aria-hidden="true" />;
  }

  if (lines.length === 0) {
    return (
      <div className="u-container" style={{ padding: "clamp(20px,4vw,40px) 0 clamp(48px,7vw,88px)" }}>
        <div className="empty-state">
          <h2>Your bag is empty</h2>
          <p>The autumn shop carries 12 designs; the wool coat and the linen shirt are out from today.</p>
          <Link href="/en/avijeh/shop/" className="btn btn-solid">
            Browse the shop
          </Link>
        </div>
      </div>
    );
  }

  const submitPromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      setErr("Enter a discount code.");
      return;
    }
    if (applyPromo(code)) {
      setErr(null);
      setCode("");
    } else {
      setErr("That code isn’t valid; this season’s code is announced in the newsletter.");
    }
  };

  return (
    <div className="u-container" style={{ padding: "0 0 clamp(48px,7vw,88px)" }}>
      <div className="cart-grid">
        <div>
          <CartLinesList />
          <p className="note-line" style={{ marginTop: 14 }}>
            The first hemming and the first size exchange are free — at the atelier or by post.
          </p>
        </div>

        <aside className="sum-box">
          <h2>Bag total</h2>
          <div className="sum-row">
            <span>Items</span>
            <span>{tomanEn(subtotal)}</span>
          </div>
          {promo ? (
            <div className="sum-row">
              <span>
                Discount {promo} ({enNum(promoPercent)}%)
              </span>
              <span className="minus">{tomanEn(discount)}</span>
            </div>
          ) : null}
          <div className="sum-row">
            <span>Shipping</span>
            <span>Calculated at the shipping step</span>
          </div>
          <div className="sum-row total">
            <span>Amount due</span>
            <b>{tomanEn(subtotal - discount)}</b>
          </div>

          <div className="promo-box">
            {promo ? (
              <div className="promo-ok" role="status">
                <span>
                  Code {promo} applied — {enNum(promoPercent)}% off
                </span>
                <button type="button" onClick={removePromo}>
                  Remove code
                </button>
              </div>
            ) : (
              <>
                <form className="promo-form" onSubmit={submitPromo} noValidate>
                  <label className="visually-hidden" htmlFor="promo-input">
                    Discount code
                  </label>
                  <input
                    id="promo-input"
                    className="u-input"
                    value={code}
                    onChange={(e) => {
                      setCode(e.target.value);
                      setErr(null);
                    }}
                    placeholder="Discount code"
                  />
                  <button type="submit" className="btn btn-line">
                    Apply code
                  </button>
                </form>
                {err ? (
                  <p className="promo-err" role="alert">
                    {err}
                  </p>
                ) : (
                  <p className="note-line">This season’s demo code: AVIJEH10 — ten percent off.</p>
                )}
              </>
            )}
          </div>

          <Link href="/en/avijeh/checkout/" className="btn btn-solid btn-wide" style={{ marginTop: 6 }}>
            Continue — checkout
          </Link>
          <Link href="/en/avijeh/shop/" className="btn-quiet" style={{ justifySelf: "center" }}>
            Back to the shop
          </Link>
        </aside>
      </div>
    </div>
  );
}

/* ================= checkout ================= */

type PlacedOrder = {
  code: string;
  name: string;
  lines: CartLine[];
  subtotal: number;
  discount: number;
  promoCodeUsed: string | null;
  shippingLabel: string;
  shipping: number;
  total: number;
};

const payMethods = [
  { id: "gateway", label: "Bank gateway — demo" },
  { id: "cod", label: "Bank transfer — demo" },
] as const;

function validPhone(v: string): boolean {
  return /^0?9\d{9}$/.test(v.replace(/[\s-]/g, ""));
}

export function CheckoutFlow() {
  const { lines, ready, subtotal, discount, promo, promoPercent, clear, removePromo } = useCart();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState<(typeof cities)[number]>(cities[0]);
  const [address, setAddress] = useState("");
  const [shipId, setShipId] = useState<string>(shippingOptions[0].id);
  const [payId, setPayId] = useState<string>(payMethods[0].id);
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);

  const cityAllowsLocal = city !== "Other cities";
  const shipOptions: ShippingOption[] = shippingOptions.filter((o) => cityAllowsLocal || !o.local);
  const ship = shipOptions.find((o) => o.id === shipId) ?? shipOptions[0];

  useEffect(() => {
    if (!shipOptions.some((o) => o.id === shipId)) setShipId(shipOptions[0].id);
  }, [city]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!ready) {
    return <div className="u-container" style={{ minHeight: "40dvh" }} aria-hidden="true" />;
  }

  if (placed) {
    return (
      <div className="u-container" style={{ padding: "0 0 clamp(48px,7vw,88px)" }}>
        <div className="order-ok">
          <h2>Your order is placed</h2>
          <p className="lead">Your order code:</p>
          <p className="order-code">{placed.code}</p>
          <div className="demo-note" role="note">
            This is a demo flow; no order is recorded, no payment is taken and no parcel will ship. On a live site, this is where the order receipt and the delivery schedule would appear.
          </div>
          <div style={{ width: "100%" }}>
            {placed.lines.map((l, i) => (
              <div className="co-mini-line" key={i}>
                <img src={l.image} alt="" width={52} height={64} loading="lazy" />
                <span>
                  {l.name}
                  <span className="m-meta">
                    {" "}
                    — Size {l.size}, color {l.color}, {enNum(l.qty)} pcs
                  </span>
                </span>
                <span className="m-total">{tomanEn(l.price * l.qty)}</span>
              </div>
            ))}
            <div className="sum-row" style={{ paddingTop: 12 }}>
              <span>Items</span>
              <span>{tomanEn(placed.subtotal)}</span>
            </div>
            {placed.discount > 0 ? (
              <div className="sum-row">
                <span>Discount {placed.promoCodeUsed}</span>
                <span className="minus">{tomanEn(placed.discount)}</span>
              </div>
            ) : null}
            <div className="sum-row">
              <span>Shipping — {placed.shippingLabel}</span>
              <span>{placed.shipping === 0 ? "Free" : tomanEn(placed.shipping)}</span>
            </div>
            <div className="sum-row total">
              <span>Order total</span>
              <b>{tomanEn(placed.total)}</b>
            </div>
          </div>
          <p className="note-line">
            Placed for {placed.name}; on a live site, the order receipt would have been sent to your email address.
          </p>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Link href="/en/avijeh/shop/" className="btn btn-solid">
              Back to the shop
            </Link>
            <Link href="/en/avijeh/" className="btn btn-line">
              Home page
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="u-container" style={{ padding: "0 0 clamp(48px,7vw,88px)" }}>
        <div className="empty-state">
          <h2>Nothing to check out yet</h2>
          <p>Add a few designs to your bag to walk through the order steps.</p>
          <Link href="/en/avijeh/shop/" className="btn btn-solid">
            Browse the shop
          </Link>
        </div>
      </div>
    );
  }

  const payable = subtotal - discount + ship.cost;

  const next1 = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (name.trim().length < 3) errs.name = "Please write your full name.";
    if (!validPhone(phone)) errs.phone = "That mobile number isn’t valid; e.g. 09123456789";
    if (!isEmail(email)) errs.email = "That email address isn’t valid.";
    setErrors(errs);
    if (Object.keys(errs).length === 0) setStep(2);
  };

  const next2 = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (address.trim().length < 12) errs.address = "Write the full address, from the neighbourhood down to the door number.";
    setErrors(errs);
    if (Object.keys(errs).length === 0) setStep(3);
  };

  const place = (e: React.FormEvent) => {
    e.preventDefault();
    const code = makeCode("AV", false);
    setPlaced({
      code,
      name: name.trim(),
      lines: lines.map((l) => ({ ...l })),
      subtotal,
      discount,
      promoCodeUsed: promo,
      shippingLabel: ship.label,
      shipping: ship.cost,
      total: payable,
    });
    clear();
    removePromo();
  };

  const stepMeta = [
    { n: "1", label: "Details" },
    { n: "2", label: "Shipping" },
    { n: "3", label: "Demo payment" },
  ];

  return (
    <div className="u-container" style={{ padding: "0 0 clamp(48px,7vw,88px)" }}>
      <ol className="steps" aria-label="Order steps">
        {stepMeta.map((s, i) => (
          <li
            key={s.n}
            className={cn("step-item", step > (i + 1) && "done")}
            aria-current={step === i + 1 ? "step" : undefined}
          >
            <span className="dot" aria-hidden="true">
              {s.n}
            </span>
            <span>{s.label}</span>
          </li>
        ))}
      </ol>

      <div className="co-grid">
        <div>
          {step === 1 ? (
            <form className="co-form" onSubmit={next1} noValidate>
              <h2 className="co-panel-title">Contact details</h2>
              <Field label="Full name" error={errors.name} required>
                <input
                  className="u-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                />
              </Field>
              <Field label="Mobile" error={errors.phone} required>
                <input
                  className="u-input"
                  inputMode="tel"
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  autoComplete="tel"
                  placeholder="09123456789"
                />
              </Field>
              <Field label="Email" error={errors.email} required>
                <input
                  className="u-input"
                  type="email"
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
              </Field>
              <div className="co-actions">
                <span />
                <button type="submit" className="btn btn-solid">
                  Next — shipping
                </button>
              </div>
            </form>
          ) : null}

          {step === 2 ? (
            <form className="co-form" onSubmit={next2} noValidate>
              <h2 className="co-panel-title">Shipping</h2>
              <Field label="City" required>
                <select
                  className="u-select"
                  value={city}
                  onChange={(e) => setCity(e.target.value as (typeof cities)[number])}
                >
                  {cities.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Field>
              <Field label="Full address" error={errors.address} required>
                <textarea
                  className="u-textarea"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </Field>
              <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
                <legend className="opt-label">Shipping method</legend>
                <div className="radio-group">
                  {shipOptions.map((o) => (
                    <label className="radio-row" key={o.id}>
                      <input
                        type="radio"
                        name="ship"
                        value={o.id}
                        checked={shipId === o.id}
                        onChange={() => setShipId(o.id)}
                      />
                      <span>{o.label}</span>
                      <span className="radio-cost">
                        {o.cost === 0 ? "Free" : tomanEn(o.cost)}
                      </span>
                    </label>
                  ))}
                </div>
                {!cityAllowsLocal ? (
                  <p className="note-line" style={{ marginTop: 8 }}>
                    The bike courier and atelier pickup serve Tehran and Karaj only.
                  </p>
                ) : null}
              </fieldset>
              <div className="co-actions">
                <button type="button" className="btn btn-line" onClick={() => setStep(1)}>
                  Back
                </button>
                <button type="submit" className="btn btn-solid">
                  Next — payment
                </button>
              </div>
            </form>
          ) : null}

          {step === 3 ? (
            <form className="co-form" onSubmit={place} noValidate>
              <h2 className="co-panel-title">Demo payment</h2>
              <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
                <legend className="opt-label">Payment method</legend>
                <div className="radio-group">
                  {payMethods.map((m) => (
                    <label className="radio-row" key={m.id}>
                      <input
                        type="radio"
                        name="pay"
                        value={m.id}
                        checked={payId === m.id}
                        onChange={() => setPayId(m.id)}
                      />
                      <span>{m.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="demo-note" role="note">
                This is a demo flow; no real payment is taken and no gateway opens. Clicking “Place order” creates a demo tracking code prefixed with AV and empties your bag.
              </div>
              <div className="co-actions">
                <button type="button" className="btn btn-line" onClick={() => setStep(2)}>
                  Back
                </button>
                <button type="submit" className="btn btn-solid">
                  Place order
                </button>
              </div>
            </form>
          ) : null}
        </div>

        <aside className="sum-box">
          <h2>Order summary</h2>
          {lines.map((l) => (
            <div className="co-mini-line" key={lineKey(l)}>
              <img src={l.image} alt="" width={52} height={64} loading="lazy" />
              <span>
                {l.name}
                <span className="m-meta">
                  {" "}
                  — Size {l.size}, {enNum(l.qty)} pcs
                </span>
              </span>
              <span className="m-total">{tomanEn(l.price * l.qty)}</span>
            </div>
          ))}
          <div className="sum-row" style={{ paddingTop: 12 }}>
            <span>Items</span>
            <span>{tomanEn(subtotal)}</span>
          </div>
          {promo ? (
            <div className="sum-row">
              <span>
                Discount {promo} ({enNum(promoPercent)}%)
              </span>
              <span className="minus">{tomanEn(discount)}</span>
            </div>
          ) : null}
          <div className="sum-row">
            <span>Shipping — {ship.label.split("—")[0].trim()}</span>
            <span>{ship.cost === 0 ? "Free" : tomanEn(ship.cost)}</span>
          </div>
          <div className="sum-row total">
            <span>Order total</span>
            <b>{tomanEn(payable)}</b>
          </div>
          <p className="sum-note">
            The discount code is applied on the bag page and carried into this total unchanged.
          </p>
        </aside>
      </div>
    </div>
  );
}

/* ================= contact form ================= */

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState(contactPage.topics[0]);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [code, setCode] = useState<string | null>(null);
  const [, setMessages] = useLocalStorage<Array<{ code: string }>>("avijeh.messages", []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = "Please write your name.";
    if (!isEmail(email)) errs.email = "That email address isn’t valid.";
    if (message.trim().length < 15) errs.message = "A few more sentences will help us answer precisely.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const c = makeCode("AV", false);
    setMessages([{ code: c }]);
    setCode(c);
  };

  if (code) {
    return (
      <div className="promo-ok" role="status" style={{ alignItems: "start", display: "grid", gap: 8 }}>
        <span>
          Your message is logged. Tracking code: <b>{code}</b>
        </span>
        <span style={{ color: "var(--muted)", fontSize: 13 }}>
          We usually reply within one business day. For returns, the atelier phone is the faster route.
        </span>
        <span className="note-line">This form is for display; no real message is sent.</span>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <Field label="Name" error={errors.name} required>
        <input className="u-input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
      </Field>
      <Field label="Email" error={errors.email} required>
        <input
          className="u-input"
          type="email"
          dir="ltr"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
        />
      </Field>
      <Field label="Topic">
        <select className="u-select" value={topic} onChange={(e) => setTopic(e.target.value)}>
          {contactPage.topics.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </Field>
      <Field label="Message" error={errors.message} required>
        <textarea
          className="u-textarea"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="e.g. I’m torn between M and L in the wool coat; my chest measures 96 cm."
        />
      </Field>
      <button type="submit" className="btn btn-solid">
        Send message
      </button>
      <p className="note-line">This form is for display; no real message is sent.</p>
    </form>
  );
}
