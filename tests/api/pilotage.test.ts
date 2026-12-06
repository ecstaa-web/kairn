import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { billedAt, getAdminMetrics, monthlyCents, mrrAt } from "@/features/metrics/service";
import { getPortfolio, riskReasons } from "@/features/portfolio/service";
import { ForbiddenError } from "@/server/auth/guard";
import { makeOrg, makeUser, resetDb } from "../support/db";

const DAY = 86_400_000;
const NOW = new Date("2026-12-06T12:00:00Z");
const ago = (d: number) => new Date(NOW.getTime() - d * DAY);

async function scoreFor(orgId: string, global: number, at: Date) {
  const ref = await db.referential.upsert({
    where: { key: "test" },
    update: {},
    create: { key: "test", title: "Test" },
  });
  const version = await db.referentialVersion.upsert({
    where: { referentialId_version: { referentialId: ref.id, version: "1" } },
    update: {},
    create: { referentialId: ref.id, version: "1", content: {}, checksum: "x" },
  });
  const assessment =
    (await db.assessment.findFirst({ where: { organizationId: orgId } })) ??
    (await db.assessment.create({
      data: { organizationId: orgId, referentialVersionId: version.id },
    }));
  await db.scoreSnapshot.create({
    data: {
      organizationId: orgId,
      assessmentId: assessment.id,
      global,
      domains: {},
      reason: "test",
      createdAt: at,
    },
  });
}

describe("pilotage : calcul du MRR", () => {
  it("lisse l'annuel sur douze mois et compte un impayé en relance", () => {
    const monthly = monthlyCents({ planKey: "pilotage", interval: "month" });
    const yearly = monthlyCents({ planKey: "pilotage", interval: "year" });
    expect(monthly).toBeGreaterThan(0);
    expect(yearly).toBeLessThan(monthly);
    expect(monthlyCents({ planKey: "inconnu", interval: "month" })).toBe(0);
    const base = { planKey: "pilotage", interval: "month", createdAt: ago(60), updatedAt: ago(1) };
    expect(billedAt({ ...base, status: "PAST_DUE" }, NOW)).toBe(true);
    expect(billedAt({ ...base, status: "INCOMPLETE" }, NOW)).toBe(false);
    // Résilié hier : facturé il y a 10 jours, plus aujourd'hui.
    expect(billedAt({ ...base, status: "CANCELED" }, ago(10))).toBe(true);
    expect(billedAt({ ...base, status: "CANCELED" }, NOW)).toBe(false);
    // Pas encore souscrit à la date demandée.
    expect(billedAt({ ...base, status: "ACTIVE" }, ago(90))).toBe(false);
    expect(
      mrrAt(
        [
          { ...base, status: "ACTIVE" },
          { ...base, status: "TRIALING" },
        ],
        NOW,
      ),
    ).toBe(monthly);
  });
});

describe("pilotage : tableau de bord administrateur", () => {
  beforeEach(resetDb);

  it("refuse tout autre rôle que le super-administrateur", async () => {
    const user = await makeUser();
    for (const role of ["CONSULTANT", "PRESCRIBER", "CLIENT_OWNER", null] as const)
      await expect(getAdminMetrics({ user, role }, NOW)).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("calcule MRR, churn, entonnoir, secteurs et prescripteurs", async () => {
    const user = await makeUser();
    const a = await makeOrg("A");
    const b = await makeOrg("B");
    const c = await makeOrg("C");
    await db.organization.update({ where: { id: c.id }, data: { sector: "industrie" } });
    await db.subscription.createMany({
      data: [
        {
          organizationId: a.id,
          planKey: "pilotage",
          interval: "month",
          status: "ACTIVE",
          createdAt: ago(120),
        },
        {
          organizationId: b.id,
          planKey: "essentiel",
          interval: "year",
          status: "PAST_DUE",
          createdAt: ago(200),
        },
        {
          organizationId: c.id,
          planKey: "maitrise",
          interval: "month",
          status: "CANCELED",
          createdAt: ago(100),
          updatedAt: ago(5),
        },
      ],
    });
    await scoreFor(a.id, 40, ago(3));
    await scoreFor(b.id, 80, ago(3));
    await db.lead.create({
      data: { email: "l@prospect.example", source: "test", createdAt: ago(10) },
    });
    await db.publicDiagnostic.createMany({
      data: [1, 2, 3].map(() => ({
        answers: {},
        score: 50,
        sector: "btp",
        headcount: 20,
        createdAt: ago(5),
      })),
    });
    const presc = await db.prescriber.create({
      data: { userId: user.id, firmName: "Cabinet Test", kind: "expert-comptable", code: "TEST01" },
    });
    await db.referral.createMany({
      data: [
        { prescriberId: presc.id, status: "CLICKED" },
        { prescriberId: presc.id, status: "CONVERTED" },
      ],
    });

    const m = await getAdminMetrics({ user, role: "SUPER_ADMIN" }, NOW);
    const expected =
      monthlyCents({ planKey: "pilotage", interval: "month" }) +
      monthlyCents({ planKey: "essentiel", interval: "year" });
    expect(m.mrrCents).toBe(expected);
    expect(m.arrCents).toBe(expected * 12);
    expect(m.customers).toBe(2);
    expect(m.pastDue).toBe(1);
    expect(m.churn30).toEqual({ churned: 1, base: 3, rate: 1 / 3 });
    expect(m.history).toHaveLength(12);
    expect(m.history.at(-1)!.cents).toBe(expected);
    expect(m.funnel.map((f) => f.value)).toEqual([3, 1, 3, 0]);
    expect(m.sectors.find((s) => s.slug === "btp")).toMatchObject({
      organizations: 2,
      customers: 2,
      averageScore: 60,
    });
    expect(m.prescribers[0]).toMatchObject({ code: "TEST01", clicks: 2, signups: 1, customers: 1 });
  });
});

describe("portefeuille consultant", () => {
  beforeEach(resetDb);

  it("explique chaque motif de vigilance", () => {
    expect(
      riskReasons(
        {
          score: 42,
          overdue: 3,
          blocked: 1,
          expiredEvidence: 2,
          subscription: "PAST_DUE",
          lastActivityAt: ago(45),
        },
        NOW,
      ),
    ).toEqual([
      "Paiement en retard",
      "Score faible (42/100)",
      "3 actions en retard",
      "1 action bloquée",
      "2 preuves expirées",
      "Aucune activité depuis 30 jours",
    ]);
    expect(
      riskReasons(
        {
          score: 80,
          overdue: 2,
          blocked: 0,
          expiredEvidence: 0,
          subscription: "ACTIVE",
          lastActivityAt: ago(2),
        },
        NOW,
      ),
    ).toEqual([]);
  });

  it("ne montre au consultant que ses clients assignés, les plus fragiles en premier", async () => {
    const consultant = await makeUser();
    const mine = await makeOrg("Assignée");
    const fragile = await makeOrg("Fragile");
    const other = await makeOrg("Autre cabinet");
    await db.consultantAssignment.createMany({
      data: [mine, fragile].map((o) => ({ consultantId: consultant.id, organizationId: o.id })),
    });
    await scoreFor(mine.id, 70, ago(40));
    await scoreFor(mine.id, 82, ago(1));
    await scoreFor(fragile.id, 35, ago(1));
    await db.activity.createMany({
      data: [mine, fragile].map((o) => ({
        organizationId: o.id,
        kind: "test",
        summary: "Réponse",
        createdAt: ago(1),
      })),
    });
    await db.action.create({
      data: {
        organizationId: fragile.id,
        domain: "cyber",
        title: "Activer la MFA",
        description: "—",
        criticality: 3,
        effort: 1,
        gain: 5,
        priority: 15,
        dueAt: ago(3),
      },
    });

    const rows = await getPortfolio({ user: consultant, role: "CONSULTANT" }, NOW);
    expect(rows.map((r) => r.id)).toEqual([fragile.id, mine.id]);
    expect(rows.some((r) => r.id === other.id)).toBe(false);
    expect(rows[0]).toMatchObject({ score: 35, overdue: 1, openActions: 1 });
    expect(rows[1]).toMatchObject({ score: 82, trend30: 12, risks: [] });

    const all = await getPortfolio({ user: await makeUser(), role: "SUPER_ADMIN" }, NOW);
    expect(all).toHaveLength(3);
    await expect(
      getPortfolio({ user: consultant, role: "PRESCRIBER" }, NOW),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });
});
