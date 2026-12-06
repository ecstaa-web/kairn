import "server-only";
import { db } from "@/server/db";
import { assertPlatform } from "@/server/auth/platform";
import { getPlans, getSectors } from "@/content/load";
import { planPricing, type BillingInterval } from "@/features/billing/pricing";
import type { Role, SubscriptionStatus } from "@/generated/prisma/enums";

type PlatformLike = { user: { id: string }; role: Role | null };

const DAY = 86_400_000;
/** Statuts encore facturés : un impayé en cours de relance compte toujours dans le MRR. */
const BILLED: readonly SubscriptionStatus[] = ["ACTIVE", "PAST_DUE"];

type SubLike = {
  planKey: string;
  interval: string;
  status: SubscriptionStatus;
  createdAt: Date;
  updatedAt: Date;
};

/** Équivalent mensuel HT d'un abonnement (annuel lissé sur 12 mois), en centimes. */
export function monthlyCents(sub: Pick<SubLike, "planKey" | "interval">): number {
  const catalogue = getPlans();
  const plan = catalogue.plans.find((p) => p.key === sub.planKey);
  if (!plan) return 0;
  return planPricing(plan, sub.interval as BillingInterval, catalogue.annualDiscountMonths)
    .monthlyEquivalentCents;
}

/**
 * Abonnement facturé à une date donnée. Faute de date de résiliation dédiée, un abonnement
 * résilié est considéré actif jusqu'à sa dernière mise à jour (approximation documentée, D-037).
 */
export function billedAt(sub: SubLike, at: Date): boolean {
  if (sub.createdAt > at) return false;
  if (BILLED.includes(sub.status)) return true;
  if (sub.status === "CANCELED" || sub.status === "SUSPENDED") return sub.updatedAt > at;
  return false;
}

export function mrrAt(subs: readonly SubLike[], at: Date): number {
  return subs.filter((s) => billedAt(s, at)).reduce((sum, s) => sum + monthlyCents(s), 0);
}

/** Fin de mois UTC, `n` mois avant `now` (0 = maintenant). */
function monthEnd(now: Date, n: number): Date {
  if (n === 0) return now;
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - n + 1, 1) - 1);
}

/** Tableau de bord de pilotage (super-administrateur). */
export async function getAdminMetrics(ctx: PlatformLike, now = new Date()) {
  assertPlatform(ctx, "admin:metrics");
  const since90 = new Date(now.getTime() - 90 * DAY);
  const since30 = new Date(now.getTime() - 30 * DAY);

  const [subs, orgs, diagnostics, leads, prescribers, latestScores] = await Promise.all([
    db.subscription.findMany({
      select: {
        planKey: true,
        interval: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        organizationId: true,
      },
    }),
    db.organization.findMany({ select: { id: true, sector: true, createdAt: true } }),
    db.publicDiagnostic.count({ where: { createdAt: { gte: since90 } } }),
    db.lead.count({ where: { createdAt: { gte: since90 } } }),
    db.prescriber.findMany({
      select: {
        id: true,
        firmName: true,
        code: true,
        referrals: { select: { status: true } },
        commissions: { select: { amountCents: true } },
      },
    }),
    db.scoreSnapshot.findMany({
      where: { global: { not: null } },
      orderBy: { createdAt: "desc" },
      distinct: ["organizationId"],
      select: { organizationId: true, global: true },
    }),
  ]);

  const mrr = mrrAt(subs, now);
  const billed = subs.filter((s) => billedAt(s, now));
  const history = Array.from({ length: 12 }, (_, i) => {
    const at = monthEnd(now, 11 - i);
    return { month: at.toISOString().slice(0, 7), cents: mrrAt(subs, at) };
  });

  // Churn logo sur 30 jours : résiliations de la période / abonnés facturés au début de la période.
  const baseCount = subs.filter((s) => billedAt(s, since30)).length;
  const churned = subs.filter(
    (s) => s.status === "CANCELED" && s.updatedAt > since30 && s.createdAt <= since30,
  ).length;

  const signups = orgs.filter((o) => o.createdAt >= since90).length;
  const subscribed = subs.filter((s) => s.createdAt >= since90 && s.status !== "INCOMPLETE").length;

  const scoreByOrg = new Map(latestScores.map((s) => [s.organizationId, s.global!]));
  const billedOrgs = new Set(billed.map((s) => s.organizationId));
  const sectorNames = new Map(getSectors().map((s) => [s.slug, s.name]));
  const sectors = [...Map.groupBy(orgs, (o) => o.sector)]
    .map(([slug, list]) => {
      const scores = list.map((o) => scoreByOrg.get(o.id)).filter((v) => v !== undefined);
      return {
        slug,
        name: sectorNames.get(slug) ?? slug,
        organizations: list.length,
        customers: list.filter((o) => billedOrgs.has(o.id)).length,
        averageScore: scores.length
          ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
          : null,
      };
    })
    .sort((a, b) => b.organizations - a.organizations || a.name.localeCompare(b.name, "fr"));

  return {
    mrrCents: mrr,
    arrCents: mrr * 12,
    customers: billed.length,
    pastDue: subs.filter((s) => s.status === "PAST_DUE" || s.status === "SUSPENDED").length,
    arpaCents: billed.length ? Math.round(mrr / billed.length) : 0,
    churn30: { churned, base: baseCount, rate: baseCount ? churned / baseCount : null },
    history,
    funnel: [
      { key: "diagnostics", label: "Diagnostics gratuits", value: diagnostics },
      { key: "leads", label: "Prospects", value: leads },
      { key: "signups", label: "Inscriptions", value: signups },
      { key: "customers", label: "Abonnements", value: subscribed },
    ],
    sectors,
    prescribers: prescribers
      .map((p) => ({
        id: p.id,
        firmName: p.firmName,
        code: p.code,
        clicks: p.referrals.length,
        signups: p.referrals.filter((r) => r.status !== "CLICKED").length,
        customers: p.referrals.filter((r) => r.status === "CONVERTED").length,
        commissionsCents: p.commissions.reduce((s, c) => s + c.amountCents, 0),
      }))
      .sort((a, b) => b.commissionsCents - a.commissionsCents || b.signups - a.signups),
  };
}

export type AdminMetrics = Awaited<ReturnType<typeof getAdminMetrics>>;
