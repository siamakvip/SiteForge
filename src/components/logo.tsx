import Link from "next/link";

/**
 * Brand logo — the ORIGINAL animated SVG files, displayed through <img> so
 * their internal animation plays untouched. The html[lang] attribute picks
 * the EN/FA variant via CSS (.logo-img rules in globals.css); the files are
 * byte-identical copies of the approved brand assets (public/brand/).
 */
export function BrandLogo({
  href = "/",
  variant = "float",
  className,
}: {
  href?: string;
  /** float = on cream (public nav/footer) · chip = white chip (app sidebars) */
  variant?: "float" | "chip";
  className?: string;
}) {
  const imgs = (
    <>
      <img
        className="logo-img"
        data-lang="en"
        src="/brand/siteforge-animated-en.svg"
        alt="SiteForge"
        width={1238}
        height={359}
      />
      <img
        className="logo-img"
        data-lang="fa"
        src="/brand/siteforge-animated-fa.svg"
        alt="سایت‌فورج"
        width={1184}
        height={359}
      />
    </>
  );
  if (variant === "chip") {
    return (
      <span className={`logo-chip ${className ?? ""}`}>
        <Link href={href} aria-label="SiteForge home" className="inline-flex items-center">
          {imgs}
        </Link>
      </span>
    );
  }
  return (
    <Link href={href} aria-label="SiteForge home" className={`logo-float ${className ?? ""}`}>
      {imgs}
    </Link>
  );
}

/** Back-compat alias — same brand logo, floating variant. */
export const Logo = BrandLogo;
