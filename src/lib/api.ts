import { NextResponse } from "next/server";
import { QuotaExceededError } from "@/modules/ai-gateway/quota";

export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function bad(message: string, status = 400, code?: string) {
  return NextResponse.json(
    code ? { error: message, code } : { error: message },
    { status }
  );
}

const STATUS_BY_ERROR: Record<string, number> = {
  SITE_NOT_FOUND: 404,
  SITE_HAS_NO_SPEC: 409,
  PLAN_NOT_FOUND: 404,
  PLAN_NOT_PENDING: 409,
  PENDING_PLAN_EXISTS: 409,
  CONTENT_TYPE_NOT_FOUND: 404,
  INVALID_DIFF: 400,
  SITES_LIMIT_REACHED: 403,
  BUILD_IN_PROGRESS: 409,
  BUILD_NOT_ALLOWED: 403,
  USER_NOT_FOUND: 404,
};

/** Map service-layer errors to HTTP responses (402 for quota, etc.). */
export function errorResponse(e: unknown): NextResponse {
  if (e instanceof QuotaExceededError) {
    return NextResponse.json(
      { code: "QUOTA_EXCEEDED", error: e.message, used: e.used, quota: e.quota },
      { status: 402 }
    );
  }
  const msg = e instanceof Error ? e.message : "Something went wrong.";
  return NextResponse.json({ error: msg }, { status: STATUS_BY_ERROR[msg] ?? 500 });
}
