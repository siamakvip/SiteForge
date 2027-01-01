// Document numbering (spec §5): unique, gap-tolerant, policy-configurable.
// The increment is a SINGLE atomic SQL statement (INSERT … ON CONFLICT DO
// UPDATE … RETURNING) — safe under any concurrency without advisory locks.

import { db } from "@/lib/db";

export type DocumentKind = "order" | "invoice" | "quote" | "creditnote";

const DEFAULT_PREFIX: Record<DocumentKind, string> = {
  order: "SO",
  invoice: "INV",
  quote: "QUO",
  creditnote: "CN",
};

export function formatNumber(prefix: string, value: number, padding: number, now = new Date()): string {
  const year = now.getUTCFullYear();
  const padded = String(value).padStart(padding, "0");
  return `${prefix}-${year}-${padded}`;
}

/** Pure formatting decision (unit-tested). */
export function nextNumberPreview(
  prev: { prefix: string; lastValue: number; padding: number },
  now = new Date()
): string {
  return formatNumber(prev.prefix, prev.lastValue + 1, prev.padding, now);
}

/**
 * Atomically take the next document number for `kind`. Numbers are stamped
 * with the UTC year of issuance; the prefix/padding policy lives in the
 * NumberingSequence row (admin-adjustable per legal requirements).
 */
export async function takeNumber(kind: DocumentKind, tx?: { $queryRaw: (q: TemplateStringsArray, ...args: unknown[]) => Promise<unknown[]> }): Promise<string> {
  const client = (tx ?? db) as unknown as {
    $queryRaw: (q: TemplateStringsArray, ...args: unknown[]) => Promise<unknown[]>;
  };
  const prefix = DEFAULT_PREFIX[kind];
  const rows = (await client.$queryRaw`
    INSERT INTO "NumberingSequence" ("key", "prefix", "lastValue", "padding", "updatedAt")
    VALUES (${kind}, ${prefix}, 1, 6, now())
    ON CONFLICT ("key")
    DO UPDATE SET "lastValue" = "NumberingSequence"."lastValue" + 1, "updatedAt" = now()
    RETURNING "lastValue", "prefix", "padding"
  `) as Array<{ lastValue: number | bigint; prefix: string; padding: number }>;

  const row = rows[0];
  if (!row) throw new Error("FIN_NUMBERING_FAILED");
  return formatNumber(row.prefix, Number(row.lastValue), row.padding);
}

/** Admin helper: change the numbering policy for a document kind. */
export async function setNumberingPolicy(
  kind: DocumentKind,
  policy: { prefix?: string; padding?: number }
): Promise<void> {
  const prefix = policy.prefix ?? DEFAULT_PREFIX[kind];
  await db.numberingSequence.upsert({
    where: { key: kind },
    update: {
      ...(policy.prefix !== undefined ? { prefix: policy.prefix } : {}),
      ...(policy.padding !== undefined ? { padding: Math.min(Math.max(policy.padding, 3), 12) } : {}),
    },
    create: { key: kind, prefix, padding: policy.padding ?? 6 },
  });
}
