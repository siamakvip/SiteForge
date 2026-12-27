// Shared Shell management (roadmap V1) — the dashboard-side service.
//
// ZERO-TOKEN contract, identical to the widget instances (V4): updating the
// shell is a PURE DATA edit on the site's blueprint (no AI call, no rebuild).
// commitSpec records it as a MANUAL ledger version (protected by the
// PENDING-plan lock and rollback), and the serve-time shell injection reads
// Site.blueprintJson on every request — so a change is LIVE immediately.

import { db } from "@/lib/db";
import { commitSpec } from "@/modules/builder/versioning";
import { sanitizeSpec } from "@/modules/ai-gateway/spec";
import {
  effectiveBlueprint,
  resolveShell,
  sanitizeShell,
  type BlueprintShell,
  type SiteBlueprint,
} from "@/modules/ai-gateway/blueprint";

export class ShellUpdateError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export type SiteShellPayload = {
  /** Effective shell (blueprint definition, else spec-derived). */
  shell: BlueprintShell;
  /** Blueprint pages — the nav/CTA editors may only reference these. */
  pages: { path: string; title: string }[];
  /** React sites render their own chrome — the editor shows a note only. */
  engine: "static" | "react";
};

/** GET payload builder for the shell editor. */
export async function getSiteShell(siteId: string): Promise<SiteShellPayload> {
  const site = await db.site.findUnique({ where: { id: siteId } });
  if (!site || site.status === "DELETED") {
    throw new ShellUpdateError("SITE_NOT_FOUND", "Site not found.");
  }
  // Pre-ENGINE-PIVOT sites have no/invalid blueprintJson — fall back to the
  // spec-derived blueprint (same resolution as the serve-time renderer).
  const bp = effectiveBlueprint(site);
  if (!bp) throw new ShellUpdateError("SITE_HAS_NO_BLUEPRINT", "Site has no valid blueprint.");
  const spec = sanitizeSpec(site.specJson);
  return {
    shell: resolveShell(bp, spec),
    pages: bp.pages.map((p) => ({ path: p.path, title: p.title })),
    engine: bp.engine,
  };
}

/** PATCH body → sanitized BlueprintShell committed as a MANUAL version. */
export async function updateSiteShell(siteId: string, body: unknown): Promise<{ versionNo: number; shell: BlueprintShell }> {
  const site = await db.site.findUnique({ where: { id: siteId } });
  if (!site || site.status === "DELETED") {
    throw new ShellUpdateError("SITE_NOT_FOUND", "Site not found.");
  }
  const spec = sanitizeSpec(site.specJson);
  if (!spec) throw new ShellUpdateError("SITE_HAS_NO_SPEC", "Site has no valid spec.");
  const bp: SiteBlueprint | null = effectiveBlueprint(site);
  if (!bp) throw new ShellUpdateError("SITE_HAS_NO_BLUEPRINT", "Site has no valid blueprint.");

  const pending = await db.changePlan.count({ where: { siteId, status: "PENDING" } }).catch(() => 0);
  if (pending > 0) {
    throw new ShellUpdateError("PENDING_PLAN_LOCK", "Apply or discard the pending change plan first.");
  }

  const pagePaths = new Set(bp.pages.map((p) => p.path));
  const shell = sanitizeShell(body, pagePaths);
  // The editor never sends an empty shell — but if the caller somehow does
  // (all fields blank), keep the last known good state instead of blanking
  // the site chrome.
  if (!shell.brandText) {
    throw new ShellUpdateError("INVALID_PAYLOAD", "Shell update carried no usable fields.");
  }
  if (shell.nav.length === 0) {
    shell.nav = bp.pages.slice(0, 8).map((p) => ({ label: p.navLabel ?? p.title, pagePath: p.path }));
  }
  if (!shell.footer.copyright) {
    shell.footer.copyright = `© ${new Date().getFullYear()} ${spec.brand.name}`;
  }

  bp.shell = shell;
  const { versionNo } = await commitSpec(siteId, spec, "MANUAL", {
    blueprint: bp,
    label: "shell: update",
  });
  return { versionNo, shell };
}
