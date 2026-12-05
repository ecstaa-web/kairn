import { db } from "@/server/db";
import type { User } from "@/generated/prisma/client";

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
  },
  {
    key: "comptapro",
    name: "ComptaPro Conseil",
    siren: "443061841",
    sector: "comptabilite",
    headcount: 24,
    owner: "dirigeant@comptapro.example",
  },
  {
    key: "mecanova",
    name: "Mécanova Industrie",
    siren: "732829320",
    sector: "industrie",
    headcount: 160,
    owner: "dirigeant@mecanova.example",
  },
] as const;

/** Organisations, appartenances, portefeuille consultant et prescripteur. */
export async function seedBusinessData(users: Users) {
  const consultant = users["consultant@kairn.example"]!;
  const prescriberUser = users["prescripteur@cabinet-exemple.fr"]!;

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
  }
}
