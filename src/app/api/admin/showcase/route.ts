import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { bad, ok } from "@/lib/api";

function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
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
  } | null;

  if (!body?.title || body.title.trim().length < 2) return bad("Title is required.");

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
        specJson: JSON.stringify({
          brand: { name: body.title.trim(), tagline: body.description ?? "" },
          locale: body.locale === "fa" ? "fa" : "en",
          note: "placeholder",
        }),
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
  } | null;

  if (!body?.id) return bad("id is required.");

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
