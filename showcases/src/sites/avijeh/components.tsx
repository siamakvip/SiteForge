"use client";

/* Site-specific client components for آتلیهٔ پوشاک آویژه.
 * Cart state lives in a context (localStorage: "avijeh.cart"); the drawer,
 * /cart page and /checkout all read/write the same state. */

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
import { makeCode, toman, faNum } from "@/lib/demo";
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
  productBySlug,
  newsletter,
  contactPage,
  type Product,
  type ShippingOption,
} from "./content";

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
        aria-label={`افزایش تعداد ${name}`}
      >
        <Plus size={14} aria-hidden="true" />
      </button>
      <span className="qnum" aria-live="polite">
        {faNum(value)}
      </span>
      <button
        type="button"
        className="qbtn"
        onClick={onDec}
        aria-label={`کاهش تعداد ${name}`}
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
                سایز {l.size} — رنگ {l.color}
              </p>
              <QtyStepper
                value={l.qty}
                name={l.name}
                onInc={() => setQty(k, l.qty + 1)}
                onDec={() => setQty(k, l.qty - 1)}
              />
            </div>
            <div className="d-line-side">
              <p className="d-line-total">{toman(l.price * l.qty)}</p>
              <button type="button" className="d-remove" onClick={() => remove(k)}>
                <Trash2 size={12} aria-hidden="true" /> حذف
              </button>
            </div>
          </div>
        ) : (
          <div className="cart-line" key={k}>
            <img src={l.image} alt="" width={88} height={110} loading="lazy" />
            <div>
              {name}
              <p className="cart-line-meta">
                سایز {l.size} — رنگ {l.color} — {priceFa(l.price)}
              </p>
              <div className="cart-line-actions">
                <QtyStepper
                  value={l.qty}
                  name={l.name}
                  onInc={() => setQty(k, l.qty + 1)}
                  onDec={() => setQty(k, l.qty - 1)}
                />
                <button type="button" className="d-remove" onClick={() => remove(k)}>
                  <Trash2 size={12} aria-hidden="true" /> حذف
                </button>
              </div>
            </div>
            <div className="cart-line-side">
              <p className="cart-line-total">{toman(l.price * l.qty)}</p>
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
        aria-label="سبد خرید"
        inert={!drawerOpen}
      >
        <header className="drawer-head">
          <h2>سبد خرید</h2>
          <button
            ref={closeRef}
            type="button"
            className="drawer-close"
            onClick={closeDrawer}
            aria-label="بستن سبد خرید"
          >
            <X size={17} aria-hidden="true" />
          </button>
        </header>
        <div className="drawer-body">
          {lines.length === 0 ? (
            <div className="drawer-empty">
              <p>سبد شما خالی است؛ فروشگاه پاییز ۱۲ طرح دارد.</p>
              <Link href="/avijeh/shop/" className="btn btn-line" onClick={closeDrawer}>
                دیدن فروشگاه
              </Link>
            </div>
          ) : (
            <CartLinesList compact />
          )}
        </div>
        {lines.length > 0 ? (
          <footer className="drawer-foot">
            <div className="drawer-sum">
              <span>جمع سبد</span>
              <b>{toman(payable)}</b>
            </div>
            {promo ? <p className="sum-note">کد {promo} اعمال شده — تخفیف {toman(discount)}</p> : null}
            <p className="sum-note">هزینهٔ ارسال در مرحلهٔ تسویه حساب اضافه می‌شود.</p>
            <div style={{ display: "grid", gap: 8 }}>
              <Link href="/avijeh/checkout/" className="btn btn-solid btn-wide" onClick={closeDrawer}>
                تسویه حساب
              </Link>
              <Link href="/avijeh/cart/" className="btn btn-line btn-wide" onClick={closeDrawer}>
                مشاهدهٔ سبد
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
        <Link href="/avijeh/" className="brand">
          آویژه<span className="wm-sub">آتلیهٔ پوشاک</span>
        </Link>
        <button
          type="button"
          className="burger"
          aria-expanded={open}
          aria-label="باز و بسته کردن فهرست"
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
        </button>
        <nav className={cn("nav-links", open && "open")} aria-label="فهرست اصلی">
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
            aria-label={`سبد خرید${ready && count > 0 ? `، ${faNum(count)} کالا` : ""}`}
          >
            <ShoppingBag size={18} aria-hidden="true" />
            {ready && count > 0 ? (
              <span className="cart-badge" aria-hidden="true">
                {faNum(count)}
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
            <DemoFooter siteName={brand.name} />
          </div>
        </div>
        <div>
          <p className="foot-title">صفحات</p>
          {nav.map((n) => (
            <Link key={n.href} href={n.href}>
              {n.label}
            </Link>
          ))}
          <Link href="/avijeh/cart/">سبد خرید</Link>
        </div>
        <div>
          <p className="foot-title">آتلیه</p>
          <p style={{ padding: "3px 0" }}>{brand.address}</p>
          <a href={`tel:${normDigits(brand.phone).replace(/[^\d]/g, "")}`} dir="ltr" style={{ unicodeBidi: "plaintext" }}>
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
      setError("نشانی ایمیل معتبر نیست؛ نمونه: name@site.ir");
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
      <Field label="ایمیل" error={error ?? undefined} required>
        <input
          className="u-input"
          type="email"
          dir="ltr"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          placeholder="name@site.ir"
        />
      </Field>
      <button type="submit" className="btn btn-solid" style={{ alignSelf: "end" }}>
        عضویت در خبرنامه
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
  const [cat, setCat] = useState<string>("همه");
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
      if (cat !== "همه" && p.cat !== cat) return false;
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
    setCat("همه");
    setColors([]);
    setMinP(null);
    setMaxP(null);
    setSort("new");
  };

  const filtersDirty = cat !== "همه" || colors.length > 0 || minP !== null || maxP !== null || sort !== "new";

  return (
    <div className="u-container">
      <div className="filters">
        <div className="f-row" role="group" aria-label="فیلتر دسته">
          <span className="f-label">دسته</span>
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
        <div className="f-row" role="group" aria-label="فیلتر رنگ">
          <span className="f-label">رنگ</span>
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
          <span className="f-label">قیمت</span>
          <div className="f-selects">
            <label className="visually-hidden" htmlFor="f-min">
              حداقل قیمت
            </label>
            <select
              id="f-min"
              className="u-select"
              value={minP ?? ""}
              onChange={(e) => setMinP(e.target.value === "" ? null : Number(e.target.value))}
            >
              <option value="">از —</option>
              {PRICE_STEPS.map((v) => (
                <option key={v} value={v}>
                  {faPrice(v)} تومان
                </option>
              ))}
            </select>
            <span aria-hidden="true">تا</span>
            <label className="visually-hidden" htmlFor="f-max">
              حداکثر قیمت
            </label>
            <select
              id="f-max"
              className="u-select"
              value={maxP ?? ""}
              onChange={(e) => setMaxP(e.target.value === "" ? null : Number(e.target.value))}
            >
              <option value="">تا —</option>
              {PRICE_STEPS.map((v) => (
                <option key={v} value={v}>
                  {faPrice(v)} تومان
                </option>
              ))}
            </select>
            <label className="visually-hidden" htmlFor="f-sort">
              ترتیب نمایش
            </label>
            <select
              id="f-sort"
              className="u-select"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
            >
              <option value="new">تازه‌ترین</option>
              <option value="cheap">ارزان‌ترین</option>
              <option value="expensive">گران‌ترین</option>
            </select>
            {filtersDirty ? (
              <button type="button" className="btn-quiet" onClick={reset}>
                پاک‌کردن فیلترها
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <div className="shop-count" aria-live="polite">
        <span>{faNum(list.length)} طرح در فهرست</span>
        <span>۸ طرح از ۱۲ طرح پاییز اینجا عرضه شده؛ بقیه فقط در آتلیه</span>
      </div>

      {list.length === 0 ? (
        <div className="shop-empty">
          <h3>با این فیلترها طرحی پیدا نشد</h3>
          <p>ترکیب دسته، رنگ و بازهٔ قیمت را بازتر کنید؛ یا همهٔ فیلترها را پاک کنید.</p>
          <button type="button" className="btn btn-line" onClick={reset}>
            پاک‌کردن فیلترها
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
        <span>{faNum(p.remaining)} عدد باقی</span>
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
        <span>پارچه {faPrice(Math.round((p.fabric / p.price) * 100))}٪ + دوخت</span>
        {p.href ? <span className="go">جزئیات طرح</span> : <span>فقط در آتلیه</span>}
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
    if (!color) errs.color = "رنگ را انتخاب کنید.";
    if (!size && p.sizeSystem !== "one") errs.size = "سایز را انتخاب کنید.";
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
            عکس‌ها از همان نمونه‌ای گرفته شده که می‌فروشیم؛ برای بزرگ‌نمایی روی تصویر بزنید.
          </p>
        </div>

        <div className="pd-panel">
          <div>
            <p className="pd-price">{priceFa(p.price)}</p>
            <p className="pd-stock">
              تولید فصل: ۱۲۰ عدد — <b>{faNum(p.remaining)} عدد باقی</b>
            </p>
          </div>

          <div>
            <span className="opt-label">
              رنگ — <b>{color ?? "انتخاب نشده"}</b>
            </span>
            <div role="radiogroup" aria-label="انتخاب رنگ">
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
              سایز — <b>{size ?? (p.sizeSystem === "one" ? "یک‌سایز" : "انتخاب نشده")}</b>
            </span>
            {p.sizeSystem === "one" ? (
              <p className="note-line">این طرح یک‌سایز است؛ ابعاد در جدول جزئیات آمده.</p>
            ) : (
              <div role="radiogroup" aria-label="انتخاب سایز">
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
            افزودن به سبد
          </button>
          {added ? (
            <p className="note-line" role="status">
              به سبد اضافه شد؛ می‌توانید از پنل کنار ادامه دهید.
            </p>
          ) : null}

          <div className="bk">
            <div className="bk-head">
              <b>تفکیک قیمت</b>
              <span className="note-line">پارچه + دوخت</span>
            </div>
            <div className="bk-row">
              <span>پارچه</span>
              <span className="bk-track">
                <span className="bk-fill" style={{ width: `${fabricPct}%`, background: "var(--accent)" }} />
              </span>
              <span className="amt">{priceFa(p.fabric)}</span>
            </div>
            <div className="bk-row">
              <span>دوخت</span>
              <span className="bk-track">
                <span className="bk-fill" style={{ width: `${sewPct}%`, background: "var(--ink)" }} />
              </span>
              <span className="amt">{priceFa(p.sew)}</span>
            </div>
            <div className="bk-total">
              <span>قیمت نهایی — بدون سهم پنهان</span>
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
          <h2>سبد شما خالی است</h2>
          <p>فروشگاه پاییز ۱۲ طرح دارد؛ پالتو و پیراهن کتان این فصل از همین امروز عرضه شده‌اند.</p>
          <Link href="/avijeh/shop/" className="btn btn-solid">
            دیدن فروشگاه
          </Link>
        </div>
      </div>
    );
  }

  const submitPromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      setErr("کد تخفیف را بنویسید.");
      return;
    }
    if (applyPromo(code)) {
      setErr(null);
      setCode("");
    } else {
      setErr("کد تخفیف معتبر نیست؛ کد فعلی این فصل در خبرنامه اعلام می‌شود.");
    }
  };

  return (
    <div className="u-container" style={{ padding: "0 0 clamp(48px,7vw,88px)" }}>
      <div className="cart-grid">
        <div>
          <CartLinesList />
          <p className="note-line" style={{ marginTop: 14 }}>
            اصلاح قد پاچه و تعویض سایز نخست، در آتلیه یا با پست، رایگان است.
          </p>
        </div>

        <aside className="sum-box">
          <h2>جمع سبد</h2>
          <div className="sum-row">
            <span>جمع کالاها</span>
            <span>{toman(subtotal)}</span>
          </div>
          {promo ? (
            <div className="sum-row">
              <span>
                تخفیف {promo} ({faNum(promoPercent)}٪)
              </span>
              <span className="minus">{toman(discount)}</span>
            </div>
          ) : null}
          <div className="sum-row">
            <span>ارسال</span>
            <span>در مرحلهٔ ارسال محاسبه می‌شود</span>
          </div>
          <div className="sum-row total">
            <span>مبلغ قابل پرداخت</span>
            <b>{toman(subtotal - discount)}</b>
          </div>

          <div className="promo-box">
            {promo ? (
              <div className="promo-ok" role="status">
                <span>
                  کد {promo} اعمال شد — {faNum(promoPercent)}٪ تخفیف
                </span>
                <button type="button" onClick={removePromo}>
                  حذف کد
                </button>
              </div>
            ) : (
              <>
                <form className="promo-form" onSubmit={submitPromo} noValidate>
                  <label className="visually-hidden" htmlFor="promo-input">
                    کد تخفیف
                  </label>
                  <input
                    id="promo-input"
                    className="u-input"
                    value={code}
                    onChange={(e) => {
                      setCode(e.target.value);
                      setErr(null);
                    }}
                    placeholder="کد تخفیف"
                  />
                  <button type="submit" className="btn btn-line">
                    اعمال کد
                  </button>
                </form>
                {err ? (
                  <p className="promo-err" role="alert">
                    {err}
                  </p>
                ) : (
                  <p className="note-line">کد نمایشی این فصل: AVIJEH10 — ده درصد تخفیف.</p>
                )}
              </>
            )}
          </div>

          <Link href="/avijeh/checkout/" className="btn btn-solid btn-wide" style={{ marginTop: 6 }}>
            ادامهٔ خرید — تسویه حساب
          </Link>
          <Link href="/avijeh/shop/" className="btn-quiet" style={{ justifySelf: "center" }}>
            بازگشت به فروشگاه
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
  { id: "gateway", label: "درگاه بانکی — نمایشی" },
  { id: "cod", label: "کارت‌به‌کارت — نمایشی" },
] as const;

function normDigits(v: string): string {
  return v
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}

function validPhone(v: string): boolean {
  return /^0?9\d{9}$/.test(normDigits(v).replace(/[\s-]/g, ""));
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

  const cityAllowsLocal = city !== "سایر شهرها";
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
          <h2>سفارش شما ثبت شد</h2>
          <p className="lead">کد پیگیری سفارش:</p>
          <p className="order-code">{placed.code}</p>
          <div className="demo-note" role="note">
            این جریان نمایشی است؛ سفارشی ثبت نمی‌شود، پرداختی انجام نمی‌گیرد و بسته‌ای ارسال نخواهد شد. در سایت واقعی، همین‌جا رسید سفارش و زمان‌بندی ارسال نمایش داده می‌شد.
          </div>
          <div style={{ width: "100%" }}>
            {placed.lines.map((l, i) => (
              <div className="co-mini-line" key={i}>
                <img src={l.image} alt="" width={52} height={64} loading="lazy" />
                <span>
                  {l.name}
                  <span className="m-meta">
                    {" "}
                    — سایز {l.size}، رنگ {l.color}، {faNum(l.qty)} عدد
                  </span>
                </span>
                <span className="m-total">{toman(l.price * l.qty)}</span>
              </div>
            ))}
            <div className="sum-row" style={{ paddingTop: 12 }}>
              <span>جمع کالاها</span>
              <span>{toman(placed.subtotal)}</span>
            </div>
            {placed.discount > 0 ? (
              <div className="sum-row">
                <span>تخفیف {placed.promoCodeUsed}</span>
                <span className="minus">{toman(placed.discount)}</span>
              </div>
            ) : null}
            <div className="sum-row">
              <span>ارسال — {placed.shippingLabel}</span>
              <span>{placed.shipping === 0 ? "رایگان" : toman(placed.shipping)}</span>
            </div>
            <div className="sum-row total">
              <span>مبلغ سفارش</span>
              <b>{toman(placed.total)}</b>
            </div>
          </div>
          <p className="note-line">
            به نام {placed.name}؛ در سایت واقعی، رسید سفارش به نشانی ایمیل شما می‌رفت.
          </p>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Link href="/avijeh/shop/" className="btn btn-solid">
              بازگشت به فروشگاه
            </Link>
            <Link href="/avijeh/" className="btn btn-line">
              صفحهٔ اصلی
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
          <h2>سبدی برای تسویه حساب نیست</h2>
          <p>برای طی کردن مراحل سفارش، نخست چند طرح به سبد اضافه کنید.</p>
          <Link href="/avijeh/shop/" className="btn btn-solid">
            دیدن فروشگاه
          </Link>
        </div>
      </div>
    );
  }

  const payable = subtotal - discount + ship.cost;

  const next1 = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (name.trim().length < 3) errs.name = "نام و نام خانوادگی را کامل بنویسید.";
    if (!validPhone(phone)) errs.phone = "شمارهٔ موبایل معتبر نیست؛ نمونه: ۰۹۱۲۳۴۵۶۷۸۹";
    if (!isEmail(email)) errs.email = "نشانی ایمیل معتبر نیست.";
    setErrors(errs);
    if (Object.keys(errs).length === 0) setStep(2);
  };

  const next2 = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (address.trim().length < 12) errs.address = "نشانی را کامل بنویسید؛ از محله تا پلاک.";
    setErrors(errs);
    if (Object.keys(errs).length === 0) setStep(3);
  };

  const place = (e: React.FormEvent) => {
    e.preventDefault();
    const code = makeCode("AV");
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
    { n: "۱", label: "اطلاعات" },
    { n: "۲", label: "ارسال" },
    { n: "۳", label: "پرداخت نمایشی" },
  ];

  return (
    <div className="u-container" style={{ padding: "0 0 clamp(48px,7vw,88px)" }}>
      <ol className="steps" aria-label="مرحله‌های سفارش">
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
              <h2 className="co-panel-title">اطلاعات تماس</h2>
              <Field label="نام و نام خانوادگی" error={errors.name} required>
                <input
                  className="u-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                />
              </Field>
              <Field label="موبایل" error={errors.phone} required>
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
              <Field label="ایمیل" error={errors.email} required>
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
                  مرحلهٔ بعد — ارسال
                </button>
              </div>
            </form>
          ) : null}

          {step === 2 ? (
            <form className="co-form" onSubmit={next2} noValidate>
              <h2 className="co-panel-title">ارسال</h2>
              <Field label="شهر" required>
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
              <Field label="نشانی کامل" error={errors.address} required>
                <textarea
                  className="u-textarea"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </Field>
              <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
                <legend className="opt-label">روش ارسال</legend>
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
                        {o.cost === 0 ? "رایگان" : toman(o.cost)}
                      </span>
                    </label>
                  ))}
                </div>
                {!cityAllowsLocal ? (
                  <p className="note-line" style={{ marginTop: 8 }}>
                    پیک و تحویل در آتلیه فقط برای تهران و کرج فعال است.
                  </p>
                ) : null}
              </fieldset>
              <div className="co-actions">
                <button type="button" className="btn btn-line" onClick={() => setStep(1)}>
                  بازگشت
                </button>
                <button type="submit" className="btn btn-solid">
                  مرحلهٔ بعد — پرداخت
                </button>
              </div>
            </form>
          ) : null}

          {step === 3 ? (
            <form className="co-form" onSubmit={place} noValidate>
              <h2 className="co-panel-title">پرداخت نمایشی</h2>
              <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
                <legend className="opt-label">روش پرداخت</legend>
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
                این جریان نمایشی است؛ هیچ پرداخت واقعی انجام نمی‌شود و درگاهی باز نمی‌شود. با زدن «ثبت سفارش»، یک کد پیگیری نمایشی با پیشوند AV ساخته می‌شود و سبد خالی خواهد شد.
              </div>
              <div className="co-actions">
                <button type="button" className="btn btn-line" onClick={() => setStep(2)}>
                  بازگشت
                </button>
                <button type="submit" className="btn btn-solid">
                  ثبت سفارش
                </button>
              </div>
            </form>
          ) : null}
        </div>

        <aside className="sum-box">
          <h2>خلاصهٔ سفارش</h2>
          {lines.map((l) => (
            <div className="co-mini-line" key={lineKey(l)}>
              <img src={l.image} alt="" width={52} height={64} loading="lazy" />
              <span>
                {l.name}
                <span className="m-meta">
                  {" "}
                  — سایز {l.size}، {faNum(l.qty)} عدد
                </span>
              </span>
              <span className="m-total">{toman(l.price * l.qty)}</span>
            </div>
          ))}
          <div className="sum-row" style={{ paddingTop: 12 }}>
            <span>جمع کالاها</span>
            <span>{toman(subtotal)}</span>
          </div>
          {promo ? (
            <div className="sum-row">
              <span>
                تخفیف {promo} ({faNum(promoPercent)}٪)
              </span>
              <span className="minus">{toman(discount)}</span>
            </div>
          ) : null}
          <div className="sum-row">
            <span>ارسال — {ship.label.split("—")[0].trim()}</span>
            <span>{ship.cost === 0 ? "رایگان" : toman(ship.cost)}</span>
          </div>
          <div className="sum-row total">
            <span>مبلغ نهایی</span>
            <b>{toman(payable)}</b>
          </div>
          <p className="sum-note">
            کد تخفیف در صفحهٔ سبد اعمال می‌شود و اینجا با همان مقدار محاسبه می‌شود.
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
    if (name.trim().length < 2) errs.name = "نام را کامل بنویسید.";
    if (!isEmail(email)) errs.email = "نشانی ایمیل معتبر نیست.";
    if (message.trim().length < 15) errs.message = "چند جملهٔ بیشتر بنویسید تا دقیق پاسخ دهیم.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const c = makeCode("AV");
    setMessages([{ code: c }]);
    setCode(c);
  };

  if (code) {
    return (
      <div className="promo-ok" role="status" style={{ alignItems: "start", display: "grid", gap: 8 }}>
        <span>
          پیام شما ثبت شد. کد پیگیری: <b>{code}</b>
        </span>
        <span style={{ color: "var(--muted)", fontSize: 13 }}>
          معمولاً تا یک روز کاری پاسخ می‌دهیم. برای مرجوعی سریع‌تر، تلفن آتلیه مسیر کوتاه‌تری است.
        </span>
        <span className="note-line">این فرم نمایشی است؛ پیام واقعی ارسال نمی‌شود.</span>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <Field label="نام" error={errors.name} required>
        <input className="u-input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
      </Field>
      <Field label="ایمیل" error={errors.email} required>
        <input
          className="u-input"
          type="email"
          dir="ltr"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
        />
      </Field>
      <Field label="موضوع">
        <select className="u-select" value={topic} onChange={(e) => setTopic(e.target.value)}>
          {contactPage.topics.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </Field>
      <Field label="پیام" error={errors.message} required>
        <textarea
          className="u-textarea"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="مثلاً: برای پالتو پشمی بین M و L مرددم؛ دور سینه ۹۶ است."
        />
      </Field>
      <button type="submit" className="btn btn-solid">
        ارسال پیام
      </button>
      <p className="note-line">این فرم نمایشی است؛ پیام واقعی ارسال نمی‌شود.</p>
    </form>
  );
}


