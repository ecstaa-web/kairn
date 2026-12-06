import "server-only";
import { z } from "zod";
import { db } from "@/server/db";
import { audit, verifyAuditChain } from "@/server/audit-log";
import { assertPlatform } from "@/server/auth/platform";
import type { Prisma } from "@/generated/prisma/client";
import type { Role } from "@/generated/prisma/enums";

type AdminCtx = { user: { id: string }; role: Role | null };

const guard = (ctx: AdminCtx) => assertPlatform(ctx, "admin:audit");
export const JOURNAL_PAGE = 50;

const filterSchema = z.object({
  action: z
    .string()
    .trim()
    .max(60)
    .regex(/^[a-z_.]*$/)
    .optional()
    .catch(undefined),
  before: z
    .string()
    .regex(/^\d{1,19}$/)
    .optional()
    .catch(undefined),
});

/** Journal d'audit, du plus récent au plus ancien, paginé par identifiant. */
export async function listAuditLog(ctx: AdminCtx, raw: { action?: string; before?: string }) {
  guard(ctx);
  const f = filterSchema.parse(raw);
  const where: Prisma.AuditLogWhereInput = {
    ...(f.action ? { action: { startsWith: f.action } } : {}),
    ...(f.before ? { id: { lt: BigInt(f.before) } } : {}),
  };
  const rows = await db.auditLog.findMany({
    where,
    orderBy: { id: "desc" },
    take: JOURNAL_PAGE + 1,
  });
  const page = rows.slice(0, JOURNAL_PAGE);
  const actorIds = [...new Set(page.map((r) => r.actorId).filter((v): v is string => !!v))];
  const orgIds = [...new Set(page.map((r) => r.organizationId).filter((v): v is string => !!v))];
  const [actors, orgs] = await Promise.all([
    db.user.findMany({ where: { id: { in: actorIds } }, select: { id: true, email: true } }),
    db.organization.findMany({ where: { id: { in: orgIds } }, select: { id: true, name: true } }),
  ]);
  const actor = new Map(actors.map((a) => [a.id, a.email]));
  const org = new Map(orgs.map((o) => [o.id, o.name]));
  return {
    rows: page.map((r) => ({
      id: r.id.toString(),
      action: r.action,
      actor: r.actorId ? (actor.get(r.actorId) ?? "compte supprimé") : "système",
      organization: r.organizationId
        ? (org.get(r.organizationId) ?? "organisation supprimée")
        : null,
      target: r.targetType
        ? `${r.targetType}${r.targetId ? ` · ${r.targetId.slice(0, 12)}` : ""}`
        : null,
      metadata: r.metadata as Record<string, unknown>,
      hash: r.hash.slice(0, 12),
      createdAt: r.createdAt,
    })),
    nextBefore: rows.length > JOURNAL_PAGE ? page.at(-1)!.id.toString() : null,
  };
}

/** Vérifie toute la chaîne ; la vérification elle-même est journalisée. */
export async function checkAuditChain(ctx: AdminCtx) {
  guard(ctx);
  const [result, total] = await Promise.all([verifyAuditChain(), db.auditLog.count()]);
  await audit({
    action: "audit.verified",
    actorId: ctx.user.id,
    metadata: result.ok ? { ok: true, total } : { ok: false, brokenAt: result.brokenAt.toString() },
  });
  return result.ok
    ? { ok: true as const, total }
    : { ok: false as const, total, brokenAt: result.brokenAt.toString() };
}
