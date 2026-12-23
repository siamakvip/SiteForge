import type { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/api";
import { verifyDomain, txtRecordName, txtRecordValue } from "@/modules/publish/domains";

/** POST — run the DNS TXT verification check now (owner/admin). */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string; domainId: string }> }) {
  const guard = await requireApiUser();
  if (!guard.ok) return guard.response;

  try {
    const { id, domainId } = await params;
    const row = await verifyDomain(id, domainId, guard.user);
    return ok({
      domain: {
        id: row.id,
        domain: row.domain,
        status: row.status,
        verifiedAt: row.verifiedAt,
        lastCheckedAt: row.lastCheckedAt,
        reason: row.reason,
        txtName: txtRecordName(row.domain),
        txtValue: txtRecordValue(row.verificationToken),
      },
    });
  } catch (e) {
    return errorResponse(e);
  }
}
