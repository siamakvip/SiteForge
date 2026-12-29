import type { NextRequest } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import { requireApiAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { bad, ok } from "@/lib/api";
import { sanitizeSpec } from "@/modules/ai-gateway/spec";
import { generateSiteSpec } from "@/modules/ai-gateway/mock/generate-site-spec";

function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/**
 * Resolve the specJson for a showcase entry (Phase 1, problem 2):
 * - explicit specJson in the request body wins — but only if it survives
 *   sanitizeSpec (admin JSON edits are validated, never stored blind);
 * - otherwise a REAL SiteSpec is generated from the entry title/locale via
 *   the deterministic generator, so showcase style references actually carry
 *   complete sites (palette/theme biasing in the wizard consumes them).
 */
function resolveSpecJson(body: {
  title: string;
  description?: string;
  locale?: string;
  specJson?: unknown;
}): Record<string, unknown> | null {
  if (body.specJson !== undefined && body.specJson !== null) {
    const sanitized = sanitizeSpec(body.specJson);
    if (!sanitized) return null;
    return sanitized as unknown as Record<string, unknown>;
  }
  const spec = generateSiteSpec({
    siteName: body.title.trim(),
    businessType: "other",
    description: body.description ?? "",
    audience: "",
    pages: ["home", "about", "contact"],
    contentLocales: body.locale === "fa" ? ["fa"] : ["en"],
    domainMode: "SUBDOMAIN",
    theme: "dark",
  });
  return spec as unknown as Record<string, unknown>;
}

export async function GET() {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  return ok({
    items: await db.showcase.findMany({ orderBy: { createdAt: "desc" } }),
  });
}

export async function POST(req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  const body = (await req.json().catch(() => null)) as {
    title?: string;
    slug?: string;
    description?: string;
    coverGradient?: string;
    tags?: string;
    locale?: string;
    featured?: boolean;
    specJson?: unknown;
  } | null;

  if (!body?.title || body.title.trim().length < 2) return bad("Title is required.");
  const specJson = resolveSpecJson({ title: body.title, description: body.description, locale: body.locale, specJson: body.specJson });
  if (!specJson) return bad("specJson is not a valid SiteSpec.");

  try {
    const item = await db.showcase.create({
      data: {
        title: body.title.trim(),
        slug: body.slug?.trim() || slugify(body.title),
        description: body.description ?? "",
        coverGradient: body.coverGradient ?? "linear-gradient(135deg,#6366F1,#8B5CF6)",
        tags: body.tags ?? "",
        locale: body.locale === "fa" ? "fa" : "en",
        featured: body.featured ?? false,
        specJson: specJson as never,
      },
    });
    return ok({ item }, 201);
  } catch {
    return bad("Slug already exists.", 409);
  }
}

export async function PATCH(req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  const body = (await req.json().catch(() => null)) as {
    id?: string;
    title?: string;
    slug?: string;
    description?: string;
    coverGradient?: string;
    tags?: string;
    locale?: string;
    featured?: boolean;
    specJson?: unknown;
  } | null;

  if (!body?.id) return bad("id is required.");

  let specUpdate: Partial<Prisma.ShowcaseUpdateInput> = {};
  if (body.specJson !== undefined) {
    const specJson = resolveSpecJson({
      title: body.title ?? "",
      description: body.description,
      locale: body.locale,
      specJson: body.specJson,
    });
    if (!specJson) return bad("specJson is not a valid SiteSpec.");
    specUpdate = { specJson: specJson as Prisma.InputJsonValue };
  }

  try {
    const item = await db.showcase.update({
      where: { id: body.id },
      data: {
        ...(body.title !== undefined ? { title: body.title } : {}),
        ...(body.slug !== undefined && body.slug.trim() !== "" ? { slug: body.slug.trim() } : {}),
        ...(body.description !== undefined ? { description: body.description } : {}),
        ...(body.coverGradient !== undefined ? { coverGradient: body.coverGradient } : {}),
        ...(body.tags !== undefined ? { tags: body.tags } : {}),
        ...(body.locale !== undefined ? { locale: body.locale === "fa" ? "fa" : "en" } : {}),
        ...(body.featured !== undefined ? { featured: body.featured } : {}),
        ...specUpdate,
      },
    });
    return ok({ item });
  } catch {
    return bad("Update failed (duplicate slug?).", 409);
  }
}

export async function DELETE(req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return bad("id is required.");

  await db.showcase.delete({ where: { id } });
  return ok({ success: true });
}
