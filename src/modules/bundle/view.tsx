// Bundle view component — server component used by the preview surface (with
// platform chat chrome around it) and the public surface (with the analytics
// beacon + abuse-report form around it). See serve.ts for the extraction and
// link-rewrite rules.

import { prepareBundlePage, rewriteInternalLinks } from "./serve";
import type { SiteBundle } from "./contract";

export function BundleSiteView({
  bundle,
  requestedPage,
  basePath,
}: {
  bundle: SiteBundle;
  requestedPage: string; // decoded page slug or "home"
  basePath: string; // "" on host-owned surfaces, "/preview/..."/"/s/..." otherwise
}) {
  const prepared = prepareBundlePage(bundle, requestedPage);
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
