import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/api";
import { addDomain, listDomains, txtRecordName, txtRecordValue } from "@/modules/publish/domains";

/** GET — list the site's connected domains (owner/admin). */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;
  try {
    const { id } = await params;
    const domains = await listDomains(id, guard.user);
    return ok({
      domains: domains.map((d) => ({
        id: d.id,
        domain: d.domain,
        status: d.status,
        verifiedAt: d.verifiedAt,
        createdAt: d.createdAt,
        txtName: txtRecordName(d.domain),
        txtValue: txtRecordValue(d.verificationToken),
      })),
    });
  } catch (e) {
    return errorResponse(e);
  }
}

/** POST — connect a new domain (Phase 4): creates a PENDING row + TXT token. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  const body = (await req.json().catch(() => null)) as { domain?: string } | null;
  if (!body?.domain || typeof body.domain !== "string") {
    return errorResponse(new Error("INVALID_DOMAIN"));
  }

  try {
    const { id } = await params;
    const row = await addDomain(id, guard.user, body.domain);
    return ok(
      {
        domain: {
          id: row.id,
          domain: row.domain,
          status: row.status,
          txtName: txtRecordName(row.domain),
          txtValue: txtRecordValue(row.verificationToken),
        },
      },
      201
    );
  } catch (e) {
    return errorResponse(e);
  }
}
