import "server-only";
import { db } from "@/server/db";
import { assertPlatform } from "@/server/auth/platform";
import type { Role, SubscriptionStatus } from "@/generated/prisma/enums";

type PlatformLike = { user: { id: string }; role: Role | null };

const DAY = 86_400_000;

export type RiskInput = {
  score: number | null;
  overdue: number;
  blocked: number;
  expiredEvidence: number;
  subscription: SubscriptionStatus | null;
  lastActivityAt: Date | null;
};

/**
 * Motifs de vigilance d'un client, du plus grave au moins grave. Règles simples et lisibles,
 * pour que le consultant sache toujours pourquoi un client remonte en tête de liste.
 */
export function riskReasons(c: RiskInput, now = new Date()): string[] {
  const reasons: string[] = [];
  if (c.subscription === "SUSPENDED") reasons.push("Espace en lecture seule (impayé)");
  else if (c.subscription === "PAST_DUE") reasons.push("Paiement en retard");
  if (c.score !== null && c.score < 50) reasons.push(`Score faible (${c.score}/100)`);
  if (c.overdue >= 3) reasons.push(`${c.overdue} actions en retard`);
  if (c.blocked > 0)
    reasons.push(
      `${c.blocked} action${c.blocked > 1 ? "s" : ""} bloquée${c.blocked > 1 ? "s" : ""}`,
    );
  if (c.expiredEvidence > 0)
    reasons.push(
      `${c.expiredEvidence} preuve${c.expiredEvidence > 1 ? "s" : ""} expirée${c.expiredEvidence > 1 ? "s" : ""}`,
    );
  if (!c.lastActivityAt || now.getTime() - c.lastActivityAt.getTime() > 30 * DAY)
    reasons.push("Aucune activité depuis 30 jours");
  return reasons;
}

/** Portefeuille du consultant (ses clients assignés) ; tous les clients pour le super-administrateur. */
export async function getPortfolio(ctx: PlatformLike, now = new Date()) {
  assertPlatform(ctx, "portfolio:read");
  const orgs = await db.organization.findMany({
    where:
      ctx.role === "SUPER_ADMIN" ? {} : { assignments: { some: { consultantId: ctx.user.id } } },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      sector: true,
      headcount: true,
      status: true,
      subscription: { select: { status: true, planKey: true } },
    },
  });
  if (!orgs.length) return [];
  const ids = orgs.map((o) => o.id);
  const ago30 = new Date(now.getTime() - 30 * DAY);
  const in30 = new Date(now.getTime() + 30 * DAY);

  const [latest, older, openActions, evidences, activities] = await Promise.all([
    db.scoreSnapshot.findMany({
      where: { organizationId: { in: ids }, global: { not: null } },
      orderBy: { createdAt: "desc" },
      distinct: ["organizationId"],
      select: { organizationId: true, global: true, createdAt: true },
    }),
    db.scoreSnapshot.findMany({
      where: { organizationId: { in: ids }, global: { not: null }, createdAt: { lte: ago30 } },
      orderBy: { createdAt: "desc" },
      distinct: ["organizationId"],
      select: { organizationId: true, global: true },
    }),
    db.action.findMany({
      where: { organizationId: { in: ids }, status: { not: "DONE" } },
      select: { organizationId: true, status: true, dueAt: true },
    }),
    db.evidence.findMany({
      where: { organizationId: { in: ids }, deletedAt: null, validUntil: { not: null, lte: in30 } },
      select: { organizationId: true, validUntil: true },
    }),
    db.activity.findMany({
      where: { organizationId: { in: ids } },
      orderBy: { createdAt: "desc" },
      distinct: ["organizationId"],
      select: { organizationId: true, createdAt: true },
    }),
  ]);
  const score = new Map(latest.map((s) => [s.organizationId, s.global!]));
  const before = new Map(older.map((s) => [s.organizationId, s.global!]));
  // Dernière activité : fil métier ou dernier recalcul du score (chaque réponse d'audit en crée un).
  const lastActivity = new Map<string, Date>();
  for (const e of [
    ...activities.map((a) => ({ id: a.organizationId, at: a.createdAt })),
    ...latest.map((s) => ({ id: s.organizationId, at: s.createdAt })),
  ]) {
    const cur = lastActivity.get(e.id);
    if (!cur || e.at > cur) lastActivity.set(e.id, e.at);
  }

  return orgs
    .map((o) => {
      const actions = openActions.filter((a) => a.organizationId === o.id);
      const ev = evidences.filter((e) => e.organizationId === o.id);
      const s = score.get(o.id) ?? null;
      const prev = before.get(o.id);
      const row = {
        id: o.id,
        name: o.name,
        sector: o.sector,
        headcount: o.headcount,
        onboarding: o.status === "ONBOARDING",
        plan: o.subscription?.planKey ?? null,
        subscription: o.subscription?.status ?? null,
        score: s,
        trend30: s !== null && prev !== undefined ? s - prev : null,
        openActions: actions.length,
        overdue: actions.filter((a) => a.dueAt && a.dueAt < now).length,
        blocked: actions.filter((a) => a.status === "BLOCKED").length,
        expiredEvidence: ev.filter((e) => e.validUntil! < now).length,
        expiringEvidence: ev.filter((e) => e.validUntil! >= now).length,
        lastActivityAt: lastActivity.get(o.id) ?? null,
      };
      return { ...row, risks: riskReasons(row, now) };
    })
    .sort((a, b) => b.risks.length - a.risks.length || a.name.localeCompare(b.name, "fr"));
}

export type PortfolioRow = Awaited<ReturnType<typeof getPortfolio>>[number];
