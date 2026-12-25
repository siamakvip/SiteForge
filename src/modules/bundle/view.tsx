// Bundle view component — server component used by the preview surface (with
// platform chat chrome around it) and the public surface (with the analytics
// beacon + abuse-report form around it). See serve.ts for the extraction and
// link-rewrite rules.
//
// ENGINE-PIVOT P3: when `widgets` is passed, agent placeholder containers are
// replaced with platform-controlled widgets (serve-time injection — see
// widgets.ts). Preview renders forms disabled; the public surface passes the
// publicSlug so submissions reach the platform endpoints.

import { prepareBundlePage, rewriteInternalLinks } from "./serve";
import type { SiteBundle } from "./contract";
import type { BlueprintWidgetRef } from "@/modules/ai-gateway/blueprint";
import type { SiteLocale } from "@/i18n/locales";

export type BundleWidgetCtx = {
  refs: BlueprintWidgetRef[];
  locale: SiteLocale;
  /** Public surface only — form endpoints require it. */
  publicSlug?: string;
};

export function BundleSiteView({
  bundle,
  requestedPage,
  basePath,
  widgets,
}: {
  bundle: SiteBundle;
  requestedPage: string; // decoded page slug or "home"
  basePath: string; // "" on host-owned surfaces, "/preview/..."/"/s/..." otherwise
  /** Preview: preview=true (forms disabled). Public: preview=false + publicSlug. */
  widgets?: BundleWidgetCtx & { preview: boolean };
}) {
  const prepared = prepareBundlePage(bundle, requestedPage, widgets);
  if (!prepared) return null;
  const { extracted, slug } = prepared;
  const body = rewriteInternalLinks(extracted.body, bundle.pages, basePath);
  const wrapperProps = {
    ...(extracted.dir ? { dir: extracted.dir } : {}),
    ...(extracted.lang ? { lang: extracted.lang } : {}),
  };
  void slug;
  return (
    <>
      {extracted.styles.map((css, i) => (
        <style key={i} dangerouslySetInnerHTML={{ __html: css }} />
      ))}
      <div {...wrapperProps} dangerouslySetInnerHTML={{ __html: body }} />
      {extracted.scripts.map((js, i) => (
        <script key={i} dangerouslySetInnerHTML={{ __html: js }} />
      ))}
    </>
  );
}
