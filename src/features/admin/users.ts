import "server-only";
import { z } from "zod";
import { db } from "@/server/db";
import { audit } from "@/server/audit-log";
import { assertPlatform } from "@/server/auth/platform";
import type { Prisma } from "@/generated/prisma/client";
import type { Role } from "@/generated/prisma/enums";

type AdminCtx = { user: { id: string }; role: Role | null };

const guard = (ctx: AdminCtx) => assertPlatform(ctx, "admin:users");
const idSchema = z.string().min(1).max(40);

/** Comptes (sans aucun secret : ni empreinte de mot de passe, ni secret TOTP). */
export async function listUsers(ctx: AdminCtx, rawQuery = "", now = new Date()) {
  guard(ctx);
  const q = rawQuery.trim().slice(0, 100);
  const where: Prisma.UserWhereInput = {
    deletedAt: null,
    ...(q
      ? {
          OR: [
            { email: { contains: q, mode: "insensitive" } },
            { name: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  const users = await db.user.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 200,
    select: {
      id: true,
      email: true,
      name: true,
      platformRole: true,
      totpEnabledAt: true,
      lockedUntil: true,
      failedLogins: true,
      createdAt: true,
      memberships: { select: { role: true, organization: { select: { name: true } } } },
      sessions: {
        where: { expiresAt: { gt: now } },
        orderBy: { lastSeenAt: "desc" },
        select: { lastSeenAt: true },
      },
    },
  });
  return users.map((u) => ({
    id: u.id,
    email: u.email,
    name: u.name,
    platformRole: u.platformRole,
    mfa: Boolean(u.totpEnabledAt),
    locked: Boolean(u.lockedUntil && u.lockedUntil > now),
    failedLogins: u.failedLogins,
    createdAt: u.createdAt,
    memberships: u.memberships.map((m) => ({ role: m.role, organization: m.organization.name })),
    activeSessions: u.sessions.length,
    lastSeenAt: u.sessions[0]?.lastSeenAt ?? null,
    self: u.id === ctx.user.id,
  }));
}

/** Lève un verrouillage après vérification d'identité hors ligne (support). */
export async function unlockUser(ctx: AdminCtx, rawId: string) {
  guard(ctx);
  const id = idSchema.safeParse(rawId);
  if (!id.success) return { ok: false as const, error: "Compte introuvable." };
  const res = await db.user.updateMany({
    where: { id: id.data, deletedAt: null },
    data: { lockedUntil: null, failedLogins: 0 },
  });
  if (!res.count) return { ok: false as const, error: "Compte introuvable." };
  await audit({
    action: "user.unlocked",
    actorId: ctx.user.id,
    targetType: "User",
    targetId: id.data,
  });
  return { ok: true as const };
}

/** Déconnecte un compte de tous ses appareils (vol de poste, départ). Pas sur son propre compte. */
export async function revokeSessions(ctx: AdminCtx, rawId: string) {
  guard(ctx);
  const id = idSchema.safeParse(rawId);
  if (!id.success) return { ok: false as const, error: "Compte introuvable." };
  if (id.data === ctx.user.id)
    return { ok: false as const, error: "Utilisez « Se déconnecter » pour votre propre compte." };
  const res = await db.session.deleteMany({ where: { userId: id.data } });
  await audit({
    action: "user.sessions_revoked",
    actorId: ctx.user.id,
    targetType: "User",
    targetId: id.data,
    metadata: { sessions: res.count },
  });
  return { ok: true as const, count: res.count };
}
