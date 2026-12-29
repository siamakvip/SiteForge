// Bundle view component — server component used by the preview surface (with
// platform chat chrome around it) and the public surface (with the analytics
// beacon + abuse-report form around it). See serve.ts for the extraction and
// link-rewrite rules.
//
// ENGINE-PIVOT P3: when `widgets` is passed, agent placeholder containers are
// replaced with platform-controlled widgets (serve-time injection — see
// widgets.ts). Preview renders forms disabled; the public surface passes the
// publicSlug so submissions reach the platform endpoints.
//
// Roadmap V1 (Shared Shell): when `shell` is passed (STATIC engine only —
// react pages render their own chrome), the agent's site header/footer are
// stripped and the platform-rendered Shared Shell (rendered from the
// blueprint's BlueprintShell definition) is injected around the page body
// BEFORE link rewriting, so shell links get the same basePath rewrite.

import { prepareBundlePage, rewriteInternalLinks } from "./serve";
import { SHELL_CSS, shellFooterHtml, shellHeaderHtml, stripAgentShellChrome } from "./shell";
import type { BlueprintShell } from "@/modules/ai-gateway/blueprint";
import type { SiteBundle } from "./contract";
import type { BlueprintWidgetRef } from "@/modules/ai-gateway/blueprint";
import type { SiteLocale } from "@/i18n/locales";

export type BundleWidgetCtx = {
  refs: BlueprintWidgetRef[];
  locale: SiteLocale;
  /** Public surface only — form endpoints require it. */
  publicSlug?: string;
};

export type BundleShellCtx = {
  shell: BlueprintShell;
  locale: SiteLocale;
  /** Decoded slug of the rendered page (drives aria-current in the nav). */
  currentSlug: string;
};

export function BundleSiteView({
  bundle,
  requestedPage,
  basePath,
  widgets,
  shell,
}: {
  bundle: SiteBundle;
  requestedPage: string; // decoded page slug or "home"
  basePath: string; // "" on host-owned surfaces, "/preview/..."/"/s/..." otherwise
  /** Preview: preview=true (forms disabled). Public: preview=false + publicSlug. */
  widgets?: BundleWidgetCtx & { preview: boolean };
  /** Shared Shell injection — static engine only (see type comment). */
  shell?: BundleShellCtx;
}) {
  const prepared = prepareBundlePage(bundle, requestedPage, widgets);
  if (!prepared) return null;
  const { extracted, slug } = prepared;
  let body = extracted.body;
  const useShell = shell && bundle.engine === "static";
  if (useShell && shell) {
    // Agent chrome out (conservative strip), platform shell in. The shell
    // markup joins the body BEFORE link rewriting so its internal links are
    // rewritten to the surface basePath like any page link.
    body = stripAgentShellChrome(body);
    body = `${shellHeaderHtml(shell.shell, { locale: shell.locale, currentSlug: slug })}\n${body}\n${shellFooterHtml(shell.shell)}`;
  }
  const rewritten = rewriteInternalLinks(body, bundle.pages, basePath);
  const wrapperProps = {
    ...(extracted.dir ? { dir: extracted.dir } : {}),
    ...(extracted.lang ? { lang: extracted.lang } : {}),
  };
  return (
    <>
      {useShell ? <style dangerouslySetInnerHTML={{ __html: SHELL_CSS }} /> : null}
      {extracted.styles.map((css, i) => (
        <style key={i} dangerouslySetInnerHTML={{ __html: css }} />
      ))}
      <div {...wrapperProps} dangerouslySetInnerHTML={{ __html: rewritten }} />
      {extracted.scripts.map((js, i) => (
        <script key={i} dangerouslySetInnerHTML={{ __html: js }} />
      ))}
    </>
  );
}
