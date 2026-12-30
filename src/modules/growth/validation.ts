// Admin-input validation (pure) — offers, segments, campaigns. The API layer
// calls this BEFORE any DB write; all rules are enforced server-side so the
// frontend can never inject targeting or discounts (spec §9, §14).

import { RULES_MAX_CONDS, RULES_MAX_DEPTH, validateRules } from "./rules";
import { coerceFrequency } from "./frequency";
import { PLACEMENT_IDS } from "./types";
import type { AudienceSpec, FrequencyCaps, PlacementId, RuleNode } from "./types";

export const OFFER_TYPES = [
  "UPSELL", "CROSS_SELL", "DISCOUNT", "BUNDLE", "UPGRADE",
  "TRIAL", "FEATURE_DISCOVERY", "RETENTION", "RENEWAL_REMINDER", "USAGE_UPGRADE",
] as const;

/**
 * Offer types that may be flagged ESSENTIAL (0.18.0 control). Essential
 * offers bypass marketing consent AND the global daily cap — that bypass is
 * exactly the marketing-bypass hole the Essential control closes: only
 * genuinely-necessary product notices (renewal/expiry reminders) qualify.
 */
export const ESSENTIAL_TYPES: readonly string[] = ["RENEWAL_REMINDER"];

export const OFFER_STATUSES = ["DRAFT", "ACTIVE", "PAUSED", "ARCHIVED"] as const;

export const CONVERSION_GOALS = [
  "PURCHASE_PLAN", "PURCHASE_DOMAIN", "PURCHASE_AI_CREDITS",
  "WALLET_TOPUP", "FEATURE_ADOPTION", "CUSTOM",
] as const;

export const PRODUCT_KINDS = ["none", "catalog", "plan", "domain"] as const;

export const CAMPAIGN_STATUSES = ["DRAFT", "SCHEDULED", "ACTIVE", "PAUSED", "COMPLETED", "ARCHIVED"] as const;

const SLUG_RE = /^[a-z0-9][a-z0-9._-]{1,63}$/;
const ICON_RE = /^[a-z0-9-]{1,40}$/;

export type FieldErrors = Record<string, string>;

function oneOf(value: unknown, list: readonly string[]): boolean {
  return typeof value === "string" && (list as readonly string[]).includes(value);
}

function optionalDate(value: unknown): Date | null | undefined {
  if (value === undefined || value === null || value === "") return value === "" ? undefined : undefined;
  if (typeof value !== "string" && !(value instanceof Date)) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function optionalTrimmed(value: unknown, maxLen: number): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed === "") return null;
  return trimmed.slice(0, maxLen);
}

/**
 * Validate a create/update offer payload. Returns normalized values or the
 * per-field error map. `partial` (PATCH) skips untouched required fields.
 */
export function validateOfferInput(
  raw: Record<string, unknown>,
  opts: { partial?: boolean } = {}
): { ok: true; value: Record<string, unknown> } | { ok: false; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const value: Record<string, unknown> = {};
  const partial = opts.partial === true;
  const has = (k: string) => !partial || raw[k] !== undefined;

  // type / status
  if (has("type")) {
    if (!oneOf(raw.type, OFFER_TYPES)) errors.type = "must be one of " + OFFER_TYPES.join("|");
    else value.type = raw.type;
  } else if (!partial) errors.type = "required";

  if (raw.status !== undefined) {
    if (!oneOf(raw.status, OFFER_STATUSES)) errors.status = "must be one of " + OFFER_STATUSES.join("|");
    else value.status = raw.status;
  }

  // slug
  if (raw.slug !== undefined) {
    if (typeof raw.slug !== "string" || !SLUG_RE.test(raw.slug)) {
      errors.slug = "lowercase letters, digits, dot, dash, underscore (3-64 chars)";
    } else {
      value.slug = raw.slug;
    }
  } else if (!partial) {
    errors.slug = "required";
  }

  // copy
  const titleEn = optionalTrimmed(raw.titleEn, 160);
  const titleFa = optionalTrimmed(raw.titleFa, 160);
  if (partial) {
    if (raw.titleEn !== undefined) {
      if (!titleEn) errors.titleEn = "must be a non-empty string";
      else value.titleEn = titleEn;
    }
    if (raw.titleFa !== undefined) {
      if (!titleFa) errors.titleFa = "must be a non-empty string";
      else value.titleFa = titleFa;
    }
  } else {
    if (!titleEn) errors.titleEn = "required (customer-facing English title)";
    if (!titleFa) errors.titleFa = "required (customer-facing Persian title)";
    if (titleEn) value.titleEn = titleEn;
    if (titleFa) value.titleFa = titleFa;
  }
  if (raw.titleEn !== undefined && !errors.titleEn) value.titleEn = titleEn;
  if (raw.titleFa !== undefined && !errors.titleFa) value.titleFa = titleFa;

  const descEn = optionalTrimmed(raw.descEn, 400);
  const descFa = optionalTrimmed(raw.descFa, 400);
  if (raw.descEn !== undefined) value.descEn = descEn;
  if (raw.descFa !== undefined) value.descFa = descFa;
  const internalNote = optionalTrimmed(raw.internalNote, 500);
  if (raw.internalNote !== undefined) value.internalNote = internalNote;

  if (raw.icon !== undefined) {
    const icon = optionalTrimmed(raw.icon, 40);
    if (icon && !ICON_RE.test(icon)) errors.icon = "lowercase letters, digits, dash";
    else value.icon = icon;
  }

  // product linkage — offers must point at REAL products, never carry prices
  const productKind = raw.productKind ?? (partial ? undefined : "none");
  if (productKind !== undefined) {
    if (!oneOf(productKind, PRODUCT_KINDS)) errors.productKind = "must be one of " + PRODUCT_KINDS.join("|");
    else value.productKind = productKind;
  }
  const productSku = optionalTrimmed(raw.productSku, 80);
  const productRef = optionalTrimmed(raw.productRef, 80);
  const kind = (value.productKind as string | undefined) ?? productKind;
  if (kind === "catalog") {
    if (productSku === null || productSku === undefined) errors.productSku = "required when productKind=catalog";
    else value.productSku = productSku;
    if (productRef !== undefined) value.productRef = productRef;
  } else {
    if (raw.productSku !== undefined) value.productSku = productSku;
    if (raw.productRef !== undefined) value.productRef = productRef;
  }
  if (raw.repurchasable !== undefined) {
    if (typeof raw.repurchasable !== "boolean") errors.repurchasable = "must be a boolean";
    else value.repurchasable = raw.repurchasable;
  }

  // placements
  if (raw.placements !== undefined || !partial) {
    const list = raw.placements;
    if (!Array.isArray(list) || list.length === 0) {
      errors.placements = "non-empty array of placement ids";
    } else if (!list.every((p) => typeof p === "string" && PLACEMENT_IDS.includes(p as PlacementId))) {
      errors.placements = "unknown placement id (allowed: " + PLACEMENT_IDS.join("|") + ")";
    } else {
      value.placements = [...new Set(list as string[])];
    }
  }

  // targeting rules
  if (raw.audienceJson !== undefined) {
    if (raw.audienceJson === null) {
      value.audienceJson = null;
    } else {
      const a = raw.audienceJson as Record<string, unknown>;
      if (typeof a !== "object" || Array.isArray(a)) {
        errors.audienceJson = "must be an object { segments?, rules? }";
      } else {
        const segs = a.segments;
        if (segs !== undefined && segs !== null && (!Array.isArray(segs) || !segs.every((s) => typeof s === "string" && SLUG_RE.test(s)))) {
          errors.audienceJson = "segments must be an array of segment slugs";
        } else {
          const rulesCheck = validateRules(a.rules);
          if (!rulesCheck.ok) errors.audienceJson = `rules: ${rulesCheck.error}`;
          else {
            const spec: AudienceSpec = {
              ...(Array.isArray(segs) ? { segments: segs as string[] } : {}),
              ...(a.rules ? { rules: a.rules as RuleNode } : {}),
            };
            value.audienceJson = Object.keys(spec).length > 0 ? spec : null;
          }
        }
      }
    }
  }
  if (raw.exclusionJson !== undefined) {
    if (raw.exclusionJson === null) {
      value.exclusionJson = null;
    } else {
      const check = validateRules(raw.exclusionJson);
      if (!check.ok) errors.exclusionJson = check.error;
      else value.exclusionJson = raw.exclusionJson;
    }
  }

  // schedule + caps
  const priority = raw.priority === undefined ? (partial ? undefined : 0) : Number(raw.priority);
  if (priority !== undefined) {
    if (!Number.isFinite(priority) || priority < -1000 || priority > 1000 || !Number.isInteger(priority)) {
      errors.priority = "integer between -1000 and 1000";
    } else {
      value.priority = priority;
    }
  }
  if (raw.essential !== undefined) {
    if (typeof raw.essential !== "boolean") errors.essential = "must be a boolean";
    else value.essential = raw.essential;
  }
  if (raw.essentialReason !== undefined) {
    const reason = optionalTrimmed(raw.essentialReason, 500);
    if (reason === null && raw.essentialReason !== null) errors.essentialReason = "must be a non-empty string or null";
    else value.essentialReason = reason;
  }
  // Essential control (0.18.0): turning essential ON requires BOTH an
  // allowed offer type and a documented, audited justification. Marketing
  // offers can never ride the essential bypass.
  if ((value.essential as boolean | undefined) === true) {
    const type = (value.type as string | undefined) ?? (partial ? undefined : undefined);
    if (type && !ESSENTIAL_TYPES.includes(type)) {
      errors.essential = `essential is reserved for ${ESSENTIAL_TYPES.join("|")} offers (marketing offers must never bypass consent/caps)`;
    }
    const reason = (value.essentialReason as string | undefined) ?? optionalTrimmed(raw.essentialReason, 500);
    if (!reason) {
      errors.essentialReason = "required when essential=true (documented justification, audited)";
    } else if (value.essentialReason === undefined) {
      value.essentialReason = reason;
    }
  }
  if (raw.startAt !== undefined) {
    const d = optionalDate(raw.startAt);
    if (d === null) errors.startAt = "invalid date";
    else if (d !== undefined) value.startAt = d;
    else value.startAt = null;
  }
  if (raw.endAt !== undefined) {
    const d = optionalDate(raw.endAt);
    if (d === null) errors.endAt = "invalid date";
    else if (d !== undefined) value.endAt = d;
    else value.endAt = null;
  }
  const start = (value.startAt as Date | null | undefined) ?? undefined;
  const end = (value.endAt as Date | null | undefined) ?? undefined;
  if (start && end && end.getTime() <= start.getTime()) {
    errors.endAt = "endAt must be after startAt";
  }
  if (raw.maxImpressions !== undefined) {
    if (raw.maxImpressions === null) value.maxImpressions = null;
    else {
      const n = Number(raw.maxImpressions);
      if (!Number.isFinite(n) || n < 1 || n > 10000 || !Number.isInteger(n)) {
        errors.maxImpressions = "integer between 1 and 10000, or null";
      } else {
        value.maxImpressions = n;
      }
    }
  }
  if (raw.frequencyJson !== undefined) {
    if (raw.frequencyJson === null) value.frequencyJson = null;
    else {
      const freq = coerceFrequency(raw.frequencyJson);
      if (!freq) errors.frequencyJson = "must be an object with perDay/perWeek/cooldownHours/dismissDays > 0";
      else value.frequencyJson = freq;
    }
  }

  // CTA
  const ctaEn = optionalTrimmed(raw.ctaEn, 60);
  const ctaFa = optionalTrimmed(raw.ctaFa, 60);
  if (raw.ctaEn !== undefined) value.ctaEn = ctaEn;
  if (raw.ctaFa !== undefined) value.ctaFa = ctaFa;
  if (raw.ctaHref !== undefined) {
    const href = optionalTrimmed(raw.ctaHref, 300);
    // Protocol-relative "//host" is browser shorthand for https://host — it
    // must not pass the internal-path branch (audit §9 hardening).
    if (href && !href.startsWith("/") && !href.startsWith("http://") && !href.startsWith("https://")) {
      errors.ctaHref = "must be an internal path (/…) or absolute URL";
    } else if (href && href.startsWith("//")) {
      errors.ctaHref = "protocol-relative URLs are not allowed (use /path or https://…)";
    } else {
      value.ctaHref = href;
    }
  }

  // Discount shape-check only — the phase 1 serve path NEVER applies it.
  if (raw.discountJson !== undefined) {
    if (raw.discountJson === null) {
      value.discountJson = null;
    } else {
      const d = raw.discountJson as Record<string, unknown>;
      const kindOk = d.kind === "percent" || d.kind === "fixed";
      const valNum = Number(d.value);
      if (typeof d !== "object" || Array.isArray(d) || !kindOk || !Number.isFinite(valNum) || valNum <= 0) {
        errors.discountJson = 'shape: { kind: "percent"|"fixed", value: >0, code?, minOrderMinor? }';
      } else if (d.kind === "percent" && valNum > 100) {
        errors.discountJson = "percent discount must be ≤ 100";
      } else {
        value.discountJson = d;
      }
    }
  }

  if (raw.conversionGoal !== undefined) {
    if (raw.conversionGoal === null) value.conversionGoal = null;
    else if (!oneOf(raw.conversionGoal, CONVERSION_GOALS)) errors.conversionGoal = "must be one of " + CONVERSION_GOALS.join("|");
    else value.conversionGoal = raw.conversionGoal;
  }
  if (raw.campaignId !== undefined) {
    if (raw.campaignId === null) value.campaignId = null;
    else if (typeof raw.campaignId !== "string" || raw.campaignId.trim() === "") errors.campaignId = "must be a campaign id or null";
    else value.campaignId = raw.campaignId.trim();
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value };
}

export function validateSegmentInput(
  raw: Record<string, unknown>,
  opts: { partial?: boolean } = {}
): { ok: true; value: Record<string, unknown> } | { ok: false; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const value: Record<string, unknown> = {};
  const partial = opts.partial === true;

  if (raw.slug !== undefined) {
    if (typeof raw.slug !== "string" || !SLUG_RE.test(raw.slug)) errors.slug = "lowercase slug (3-64 chars)";
    else value.slug = raw.slug;
  } else if (!partial) errors.slug = "required";

  const nameEn = optionalTrimmed(raw.nameEn, 120);
  const nameFa = optionalTrimmed(raw.nameFa, 120);
  if (partial) {
    if (raw.nameEn !== undefined) {
      if (!nameEn) errors.nameEn = "must be a non-empty string";
      else value.nameEn = nameEn;
    }
    if (raw.nameFa !== undefined) {
      if (!nameFa) errors.nameFa = "must be a non-empty string";
      else value.nameFa = nameFa;
    }
  } else {
    if (!nameEn) errors.nameEn = "required";
    if (!nameFa) errors.nameFa = "required";
    if (nameEn) value.nameEn = nameEn;
    if (nameFa) value.nameFa = nameFa;
  }
  if (raw.descriptionEn !== undefined) value.descriptionEn = optionalTrimmed(raw.descriptionEn, 400);
  if (raw.descriptionFa !== undefined) value.descriptionFa = optionalTrimmed(raw.descriptionFa, 400);
  if (raw.active !== undefined) {
    if (typeof raw.active !== "boolean") errors.active = "must be a boolean";
    else value.active = raw.active;
  }
  if (raw.definitionJson !== undefined && raw.definitionJson !== null) {
    const check = validateRules(raw.definitionJson);
    if (!check.ok) errors.definitionJson = check.error;
    else value.definitionJson = raw.definitionJson;
  } else if (!partial) {
    errors.definitionJson = "required (RuleNode JSON)";
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value };
}

export function validateCampaignInput(
  raw: Record<string, unknown>,
  opts: { partial?: boolean } = {}
): { ok: true; value: Record<string, unknown> } | { ok: false; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const value: Record<string, unknown> = {};
  const partial = opts.partial === true;

  if (raw.slug !== undefined) {
    if (typeof raw.slug !== "string" || !SLUG_RE.test(raw.slug)) errors.slug = "lowercase slug (3-64 chars)";
    else value.slug = raw.slug;
  } else if (!partial) errors.slug = "required";

  const name = optionalTrimmed(raw.name, 160);
  if (partial) {
    if (raw.name !== undefined) {
      if (!name) errors.name = "must be a non-empty string";
      else value.name = name;
    }
  } else {
    if (!name) errors.name = "required";
    else value.name = name;
  }
  if (raw.description !== undefined) value.description = optionalTrimmed(raw.description, 600);
  if (raw.status !== undefined) {
    if (!oneOf(raw.status, CAMPAIGN_STATUSES)) errors.status = "must be one of " + CAMPAIGN_STATUSES.join("|");
    else value.status = raw.status;
  }
  if (raw.conversionGoal !== undefined) {
    if (raw.conversionGoal === null) value.conversionGoal = null;
    else if (!oneOf(raw.conversionGoal, CONVERSION_GOALS)) errors.conversionGoal = "invalid goal";
    else value.conversionGoal = raw.conversionGoal;
  }
  if (raw.startAt !== undefined) {
    const d = optionalDate(raw.startAt);
    if (d === null) errors.startAt = "invalid date";
    else if (d !== undefined) value.startAt = d;
    else value.startAt = null;
  }
  if (raw.endAt !== undefined) {
    const d = optionalDate(raw.endAt);
    if (d === null) errors.endAt = "invalid date";
    else if (d !== undefined) value.endAt = d;
    else value.endAt = null;
  }
  const start = (value.startAt as Date | null | undefined) ?? undefined;
  const end = (value.endAt as Date | null | undefined) ?? undefined;
  if (start && end && end.getTime() <= start.getTime()) errors.endAt = "endAt must be after startAt";
  if (raw.frequencyJson !== undefined) {
    if (raw.frequencyJson === null) value.frequencyJson = null;
    else {
      const freq = coerceFrequency(raw.frequencyJson);
      if (!freq) errors.frequencyJson = "must be an object with perDay/perWeek/cooldownHours/dismissDays > 0";
      else value.frequencyJson = freq;
    }
  }
  if (raw.offerIds !== undefined) {
    if (!Array.isArray(raw.offerIds) || !raw.offerIds.every((id) => typeof id === "string")) {
      errors.offerIds = "array of offer ids";
    } else {
      value.offerIds = raw.offerIds as string[];
    }
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value };
}

// ─── Campaign status machine (spec §10: Draft/Scheduled/Active/Paused/…,
// activation without redeploy) ────────────────────────────────────────────────

const CAMPAIGN_TRANSITIONS: Record<string, string[]> = {
  DRAFT: ["DRAFT", "SCHEDULED", "ACTIVE", "ARCHIVED"],
  SCHEDULED: ["SCHEDULED", "ACTIVE", "PAUSED", "ARCHIVED"],
  ACTIVE: ["ACTIVE", "PAUSED", "COMPLETED", "ARCHIVED"],
  PAUSED: ["PAUSED", "ACTIVE", "COMPLETED", "ARCHIVED"],
  COMPLETED: ["COMPLETED", "ARCHIVED"],
  ARCHIVED: ["ARCHIVED"],
};

export function canTransitionCampaign(from: string, to: string): boolean {
  return CAMPAIGN_TRANSITIONS[from]?.includes(to) ?? false;
}

export { RULES_MAX_CONDS, RULES_MAX_DEPTH };
