import "server-only";
import { db } from "@/server/db";

export type RateLimitResult = { allowed: boolean; remaining: number; resetAt: Date };

/**
 * Limitation de débit à fenêtre fixe stockée en Postgres (correcte en multi-instance).
 * L'upsert est atomique : le compteur est réinitialisé si la fenêtre est échue.
 */
export async function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const now = new Date();
  const resetAt = new Date(now.getTime() + windowMs);
  const rows = await db.$queryRaw<{ count: number; resetAt: Date }[]>`
    INSERT INTO "RateLimitBucket" ("key", "count", "resetAt") VALUES (${key}, 1, ${resetAt})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimitBucket"."resetAt" <= ${now} THEN 1 ELSE "RateLimitBucket"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimitBucket"."resetAt" <= ${now} THEN ${resetAt} ELSE "RateLimitBucket"."resetAt" END
    RETURNING "count", "resetAt"`;
  const row = rows[0] ?? { count: 1, resetAt };
  return {
    allowed: row.count <= limit,
    remaining: Math.max(0, limit - row.count),
    resetAt: row.resetAt,
  };
}

export async function purgeRateLimits(): Promise<number> {
  return db.rateLimitBucket
    .deleteMany({ where: { resetAt: { lt: new Date() } } })
    .then((r) => r.count);
}

export const LIMITS = {
  login: { limit: 10, windowMs: 15 * 60_000 },
  loginEmail: { limit: 5, windowMs: 15 * 60_000 },
  signup: { limit: 5, windowMs: 60 * 60_000 },
  diagnostic: { limit: 20, windowMs: 60 * 60_000 },
  passwordReset: { limit: 5, windowMs: 60 * 60_000 },
  upload: { limit: 60, windowMs: 60 * 60_000 },
  api: { limit: 300, windowMs: 60_000 },
} as const;
