import "server-only";
import { db } from "@/server/db";
import { sha256 } from "@/server/security/crypto";
import { canonicalJson } from "@/lib/canonical-json";
import type { Prisma } from "@/generated/prisma/client";

export const GENESIS_HASH = "0".repeat(64);

export type AuditEntry = {
  action: string;
  organizationId?: string | null;
  actorId?: string | null;
  targetType?: string | null;
  targetId?: string | null;
  ipHash?: string | null;
  metadata?: Record<string, unknown>;
};

/**
 * Condensat d'une entrée. Sérialisation canonique : les métadonnées sont relues depuis une
 * colonne jsonb, qui réordonne les clés ; un JSON.stringify brut casserait la vérification.
 */
export function computeAuditHash(prevHash: string, entry: AuditEntry, createdAt: Date): string {
  const payload = canonicalJson([
    entry.action,
    entry.organizationId ?? null,
    entry.actorId ?? null,
    entry.targetType ?? null,
    entry.targetId ?? null,
    entry.ipHash ?? null,
    entry.metadata ?? {},
    createdAt.toISOString(),
  ]);
  return sha256(`${prevHash}|${payload}`);
}

/**
 * Ajoute une entrée au journal d'audit. Un verrou consultatif transactionnel sérialise les
 * écritures pour garantir une chaîne de hash linéaire.
 */
export async function audit(entry: AuditEntry, tx?: Prisma.TransactionClient): Promise<void> {
  const run = async (client: Prisma.TransactionClient) => {
    await client.$executeRaw`SELECT pg_advisory_xact_lock(727001)`;
    const last = await client.auditLog.findFirst({
      orderBy: { id: "desc" },
      select: { hash: true },
    });
    const prevHash = last?.hash ?? GENESIS_HASH;
    const createdAt = new Date();
    await client.auditLog.create({
      data: {
        action: entry.action,
        organizationId: entry.organizationId ?? null,
        actorId: entry.actorId ?? null,
        targetType: entry.targetType ?? null,
        targetId: entry.targetId ?? null,
        ipHash: entry.ipHash ?? null,
        metadata: (entry.metadata ?? {}) as Prisma.InputJsonValue,
        prevHash,
        hash: computeAuditHash(prevHash, entry, createdAt),
        createdAt,
      },
    });
  };
  if (tx) return run(tx);
  await db.$transaction(run);
}

/** Vérifie l'intégrité de toute la chaîne. Renvoie l'identifiant de la première entrée invalide. */
export async function verifyAuditChain(): Promise<{ ok: true } | { ok: false; brokenAt: bigint }> {
  let prevHash = GENESIS_HASH;
  let cursor: bigint | undefined;
  for (;;) {
    const batch = await db.auditLog.findMany({
      orderBy: { id: "asc" },
      take: 500,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
    if (batch.length === 0) return { ok: true };
    for (const row of batch) {
      const expected = computeAuditHash(
        prevHash,
        {
          action: row.action,
          organizationId: row.organizationId,
          actorId: row.actorId,
          targetType: row.targetType,
          targetId: row.targetId,
          ipHash: row.ipHash,
          metadata: row.metadata as Record<string, unknown>,
        },
        row.createdAt,
      );
      if (row.prevHash !== prevHash || row.hash !== expected)
        return { ok: false, brokenAt: row.id };
      prevHash = row.hash;
    }
    cursor = batch.at(-1)?.id;
  }
}
