"use client";

// The brand logos are the ORIGINAL animated SVG files shown via <img>; their
// internal animation runs once when the image loads. Both language variants
// stay in the DOM (CSS picks the visible one by html[lang]) — so when the
// user switches language we restart the newly visible file by clone-swapping
// it, exactly like the approved étude does. Display method only: the files
// themselves are never touched.

import { useEffect } from "react";

export function LogoRestart() {
  useEffect(() => {
    let last = document.documentElement.lang;
    const obs = new MutationObserver(() => {
      const lang = document.documentElement.lang;
      if (lang === last) return;
      last = lang;
      document.querySelectorAll<HTMLElement>(`.logo-img[data-lang="${lang}"]`).forEach((im) => {
        const clone = im.cloneNode(true) as HTMLElement;
        im.parentNode?.replaceChild(clone, im);
      });
    });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    return () => obs.disconnect();
  }, []);
  return null;
}
