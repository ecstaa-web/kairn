import { createHash } from "node:crypto";
import { db } from "@/server/db";
import { tenantDb } from "@/server/tenant";
import type { User } from "@/generated/prisma/client";
import { publishBundle } from "@/features/audit/referential";
import { bundleQuestions } from "@/features/audit/bundle";
import { getCurrentAssessment, saveAnswer } from "@/features/audit/service";
import type { AnswerValue } from "@/features/scoring/engine";

type Users = Record<string, User>;

const ORGS = [
  {
    key: "batisud",
    name: "Batisud Construction",
    siren: "552100554",
    sector: "btp",
    headcount: 85,
    owner: "dirigeant@batisud.example",
    contributor: "contributeur@batisud.example",
    maturity: 0.55,
  },
  {
    key: "comptapro",
    name: "ComptaPro Conseil",
    siren: "443061841",
    sector: "comptabilite",
    headcount: 24,
    owner: "dirigeant@comptapro.example",
    maturity: 0.75,
  },
  {
    key: "mecanova",
    name: "Mécanova Industrie",
    siren: "732829320",
    sector: "industrie",
    headcount: 160,
    owner: "dirigeant@mecanova.example",
    maturity: 0.35,
  },
] as const;

/** Organisations, appartenances, portefeuille consultant et prescripteur. */
export async function seedBusinessData(users: Users) {
  const consultant = users["consultant@kairn.example"]!;
  const prescriberUser = users["prescripteur@cabinet-exemple.example"]!;

  const prescriber = await db.prescriber.upsert({
    where: { userId: prescriberUser.id },
    update: {},
    create: {
      userId: prescriberUser.id,
      firmName: "Cabinet Exemple Expertise",
      kind: "expert-comptable",
      code: "CABEX26",
      commissionRate: 0.1,
    },
  });

  for (const o of ORGS) {
    const org = await db.organization.upsert({
      where: { siren: o.siren },
      update: {},
      create: {
        name: o.name,
        siren: o.siren,
        sector: o.sector,
        headcount: o.headcount,
        status: "ACTIVE",
        isDemo: true,
        tools: ["Pennylane", "Microsoft 365"],
      },
    });
    const owner = users[o.owner]!;
    await db.membership.upsert({
      where: { userId_organizationId: { userId: owner.id, organizationId: org.id } },
      update: {},
      create: { userId: owner.id, organizationId: org.id, role: "CLIENT_OWNER" },
    });
    if ("contributor" in o) {
      const c = users[o.contributor]!;
      await db.membership.upsert({
        where: { userId_organizationId: { userId: c.id, organizationId: org.id } },
        update: {},
        create: { userId: c.id, organizationId: org.id, role: "CLIENT_CONTRIBUTOR" },
      });
    }
    if (o.key !== "mecanova") {
      await db.consultantAssignment.upsert({
        where: {
          consultantId_organizationId: { consultantId: consultant.id, organizationId: org.id },
        },
        update: {},
        create: { consultantId: consultant.id, organizationId: org.id },
      });
    }
    if (o.key === "comptapro" && !org.referralId) {
      const referral = await db.referral.create({
        data: {
          prescriberId: prescriber.id,
          status: "CONVERTED",
          convertedAt: new Date(),
          leadEmail: o.owner,
        },
      });
      await db.organization.update({ where: { id: org.id }, data: { referralId: referral.id } });
    }
    await seedAssessment(org, owner, o.key, o.maturity);
  }
}

/** Valeur pseudo-aléatoire stable dans [0, 1) : le seed reste reproductible. */
function unit(seed: string): number {
  return parseInt(createHash("sha256").update(seed).digest("hex").slice(0, 8), 16) / 0x1_0000_0000;
}

/**
 * Audit de démonstration : réponses générées de façon déterministe selon une maturité cible,
 * en trois vagues datées pour donner un historique de score (semaines passées).
 */
async function seedAssessment(
  org: { id: string; headcount: number; name: string },
  owner: User,
  key: string,
  maturity: number,
) {
  const tdb = tenantDb(org.id);
  if (await tdb.answer.count()) return;
  const version = await publishBundle();
  const fullOrg = await db.organization.findUniqueOrThrow({ where: { id: org.id } });
  const ctx = { tdb, role: "CLIENT_OWNER" as const, user: owner, org: fullOrg };
  await getCurrentAssessment(ctx);
  const questions = bundleQuestions(
    version.content as unknown as Parameters<typeof bundleQuestions>[0],
  );

  const pick = (qid: string, m: number): AnswerValue => {
    const r = unit(`${key}:${qid}`);
    if (r < m) return "yes";
    if (r < m + 0.15) return "partial";
    if (r < m + 0.2) return "unknown";
    if (r > 0.97) return "na";
    return "no";
  };
  // Trois vagues : maturité de départ plus basse, puis progression jusqu'à la cible.
  const waves = [maturity - 0.2, maturity - 0.08, maturity];
  for (const [i, m] of waves.entries()) {
    for (const q of questions) await saveAnswer(ctx, { questionId: q.id, value: pick(q.id, m) });
    const daysAgo = (waves.length - 1 - i) * 9 + 2;
    const at = new Date(Date.now() - daysAgo * 86_400_000);
    // Date les éléments de cette vague (instantanés, réponses et actions créées) dans le passé.
    await db.scoreSnapshot.updateMany({
      where: { organizationId: org.id, createdAt: { gt: new Date(Date.now() - 60_000) } },
      data: { createdAt: at },
    });
    await db.action.updateMany({
      where: { organizationId: org.id, createdAt: { gt: new Date(Date.now() - 60_000) } },
      data: { createdAt: at },
    });
    await db.action.updateMany({
      where: { organizationId: org.id, completedAt: { gt: new Date(Date.now() - 60_000) } },
      data: { completedAt: at },
    });
  }
  // Garde un seul instantané par vague (le dernier), pour une courbe lisible.
  const snaps = await tdb.scoreSnapshot.findMany({ orderBy: { createdAt: "asc" } });
  const byDay = new Map<string, string>();
  for (const s of snaps) byDay.set(s.createdAt.toISOString().slice(0, 10), s.id);
  await tdb.scoreSnapshot.deleteMany({ where: { id: { notIn: [...byDay.values()] } } });
  await tdb.scoreSnapshot.updateMany({ data: { reason: "seed" } });

  // Quelques actions en cours ou bloquées, avec responsable et échéance, pour un plan vivant.
  const open = await tdb.action.findMany({
    where: { status: "TODO" },
    orderBy: { priority: "desc" },
    take: 6,
  });
  for (const [i, a] of open.entries()) {
    await tdb.action.update({
      where: { id: a.id },
      data: {
        status: i < 2 ? "IN_PROGRESS" : i === 2 ? "BLOCKED" : "TODO",
        ownerId: owner.id,
        dueAt: a.dueAt ?? new Date(Date.now() + (7 + i * 6) * 86_400_000),
      },
    });
  }
}
