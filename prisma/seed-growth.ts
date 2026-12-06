import { db } from "@/server/db";
import { getPlans } from "@/content/load";
import { planPricing, type BillingInterval } from "@/features/billing/pricing";
import type { LeadStage } from "@/generated/prisma/enums";

/**
 * Données de démonstration « revenus et prospection » : abonnements, factures, commissions,
 * partage consenti avec le prescripteur, prospects du CRM. Toutes fictives et idempotentes :
 * rejouer le seed ne duplique rien et ne modifie pas ce qui existe déjà.
 */
const SUBSCRIPTIONS: { siren: string; plan: string; interval: BillingInterval; months: number }[] =
  [
    { siren: "552100554", plan: "pilotage", interval: "month", months: 4 },
    { siren: "443061841", plan: "essentiel", interval: "year", months: 3 },
    { siren: "732829320", plan: "maitrise", interval: "month", months: 2 },
  ];

const VAT = 0.2;

function monthsAgo(n: number, day = 5) {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - n, day, 9));
}

export async function seedGrowthData() {
  const catalogue = getPlans();
  const prescriber = await db.prescriber.findUnique({ where: { code: "CABEX26" } });

  for (const s of SUBSCRIPTIONS) {
    const org = await db.organization.findUnique({ where: { siren: s.siren } });
    if (!org) continue;
    const plan = catalogue.plans.find((p) => p.key === s.plan)!;
    const price = planPricing(plan, s.interval, catalogue.annualDiscountMonths);
    const start = monthsAgo(s.months);
    await db.subscription.upsert({
      where: { organizationId: org.id },
      update: {},
      create: {
        organizationId: org.id,
        planKey: s.plan,
        interval: s.interval,
        status: "ACTIVE",
        stripeCustomerId: `cus_demo_${s.siren}`,
        stripeSubscriptionId: `sub_demo_${s.siren}`,
        currentPeriodEnd:
          s.interval === "year"
            ? new Date(Date.UTC(start.getUTCFullYear() + 1, start.getUTCMonth(), 5))
            : monthsAgo(-1),
        createdAt: start,
      },
    });
    const periods = s.interval === "year" ? 1 : s.months + 1;
    for (let i = 0; i < periods; i++) {
      const issuedAt = monthsAgo(s.months - i);
      const ht = price.recurringCents + (i === 0 ? price.setupCents : 0);
      const period = issuedAt.toISOString().slice(0, 7);
      const id = `in_demo_${s.siren}_${period}`;
      await db.invoice.upsert({
        where: { stripeInvoiceId: id },
        update: {},
        create: {
          organizationId: org.id,
          stripeInvoiceId: id,
          number: `KRN-${period.replace("-", "")}-${s.siren.slice(-3)}`,
          amountCents: Math.round(ht * (1 + VAT)),
          currency: "eur",
          status: "paid",
          issuedAt,
        },
      });
      if (prescriber && org.referralId) {
        await db.commission.upsert({
          where: { referralId_period: { referralId: org.referralId, period } },
          update: {},
          create: {
            prescriberId: prescriber.id,
            referralId: org.referralId,
            period,
            baseCents: ht,
            amountCents: Math.round(ht * prescriber.commissionRate),
            status: i === 0 && s.months > 1 ? "PAID" : "PENDING",
          },
        });
      }
    }
  }

  if (prescriber) {
    const comptapro = await db.organization.findUnique({ where: { siren: "443061841" } });
    const owner = comptapro
      ? await db.membership.findFirst({
          where: { organizationId: comptapro.id, role: "CLIENT_OWNER" },
          include: { user: true },
        })
      : null;
    if (comptapro && owner) {
      const any = await db.sharingConsent.count({ where: { organizationId: comptapro.id } });
      if (!any) {
        await db.sharingConsent.create({
          data: {
            organizationId: comptapro.id,
            prescriberId: prescriber.id,
            scope: "score",
            grantedById: owner.userId,
            grantedAt: monthsAgo(2, 12),
          },
        });
        await db.consent.create({
          data: {
            organizationId: comptapro.id,
            userId: owner.userId,
            email: owner.user.email,
            purpose: "partage-prescripteur-score",
            version: "1",
            granted: true,
            source: "app",
            createdAt: monthsAgo(2, 12),
          },
        });
      }
    }
    const clicks = await db.referral.count({
      where: { prescriberId: prescriber.id, status: "CLICKED" },
    });
    for (let i = clicks; i < 9; i++)
      await db.referral.create({
        data: {
          prescriberId: prescriber.id,
          status: "CLICKED",
          createdAt: monthsAgo(i % 4, 3 + i),
        },
      });
  }

  await seedLeads();
}

const LEADS: {
  email: string;
  name: string;
  company: string;
  sector: string;
  headcount: number;
  stage: LeadStage;
  optIn: boolean;
  score?: number;
  daysAgo: number;
  source: string;
  notes?: string[];
  prescriber?: boolean;
  unsubscribed?: boolean;
}[] = [
  {
    email: "direction@charpentes-leroux.example",
    name: "Hugo Leroux",
    company: "Charpentes Leroux",
    sector: "btp",
    headcount: 42,
    stage: "NEW",
    optIn: true,
    score: 38,
    daysAgo: 1,
    source: "diagnostic",
  },
  {
    email: "contact@atelier-verdier.example",
    name: "Inès Verdier",
    company: "Atelier Verdier",
    sector: "industrie",
    headcount: 67,
    stage: "NEW",
    optIn: true,
    score: 51,
    daysAgo: 3,
    source: "diagnostic",
  },
  {
    email: "gerance@cabinet-amont.example",
    name: "Paul Amont",
    company: "Cabinet Amont",
    sector: "comptabilite",
    headcount: 18,
    stage: "NEW",
    optIn: false,
    score: 62,
    daysAgo: 4,
    source: "diagnostic",
    prescriber: true,
  },
  {
    email: "dg@transports-nadal.example",
    name: "Sofia Nadal",
    company: "Transports Nadal",
    sector: "transport",
    headcount: 120,
    stage: "CONTACTED",
    optIn: true,
    score: 44,
    daysAgo: 9,
    source: "diagnostic",
    notes: ["Appel de découverte : préoccupée par NIS2, demande un devis Pilotage."],
  },
  {
    email: "rh@clinique-saint-roch.example",
    name: "Marc Ribeiro",
    company: "Clinique Saint-Roch",
    sector: "sante",
    headcount: 210,
    stage: "CONTACTED",
    optIn: false,
    daysAgo: 12,
    source: "salon",
  },
  {
    email: "contact@menuiserie-blanc.example",
    name: "Élodie Blanc",
    company: "Menuiserie Blanc",
    sector: "btp",
    headcount: 25,
    stage: "MEETING",
    optIn: true,
    score: 33,
    daysAgo: 15,
    source: "diagnostic",
    notes: ["Rendez-vous visio jeudi 10 h avec la gérante et son expert-comptable."],
  },
  {
    email: "daf@agro-perrin.example",
    name: "Lucas Perrin",
    company: "Agro Perrin",
    sector: "agroalimentaire",
    headcount: 95,
    stage: "MEETING",
    optIn: false,
    daysAgo: 19,
    source: "recommandation",
  },
  {
    email: "direction@plasturgie-mercier.example",
    name: "Chloé Mercier",
    company: "Plasturgie Mercier",
    sector: "industrie",
    headcount: 140,
    stage: "QUOTE",
    optIn: true,
    score: 47,
    daysAgo: 24,
    source: "diagnostic",
    notes: ["Proposition Pilotage envoyée, relance prévue fin de semaine."],
  },
  {
    email: "associes@fiduciaire-roux.example",
    name: "Théo Roux",
    company: "Fiduciaire Roux",
    sector: "comptabilite",
    headcount: 31,
    stage: "QUOTE",
    optIn: true,
    score: 58,
    daysAgo: 28,
    source: "diagnostic",
    prescriber: true,
  },
  {
    email: "contact@electricite-garnier.example",
    name: "Nina Garnier",
    company: "Électricité Garnier",
    sector: "btp",
    headcount: 54,
    stage: "WON",
    optIn: true,
    score: 41,
    daysAgo: 40,
    source: "diagnostic",
  },
  {
    email: "dirigeant@logistique-moreau.example",
    name: "Adam Moreau",
    company: "Logistique Moreau",
    sector: "transport",
    headcount: 76,
    stage: "LOST",
    optIn: false,
    daysAgo: 45,
    source: "salon",
    notes: ["Préfère traiter en interne cette année. Recontacter en septembre."],
  },
  {
    email: "contact@imprimerie-faure.example",
    name: "Jade Faure",
    company: "Imprimerie Faure",
    sector: "industrie",
    headcount: 22,
    stage: "NEW",
    optIn: true,
    score: 55,
    daysAgo: 20,
    source: "diagnostic",
    unsubscribed: true,
  },
];

async function seedLeads() {
  for (const l of LEADS) {
    if (await db.lead.findUnique({ where: { email: l.email } })) continue;
    const createdAt = new Date(Date.now() - l.daysAgo * 86_400_000);
    const lead = await db.lead.create({
      data: {
        email: l.email,
        name: l.name,
        company: l.company,
        sector: l.sector,
        headcount: l.headcount,
        stage: l.stage,
        source: l.source,
        marketingOptIn: l.optIn && !l.unsubscribed,
        unsubscribedAt: l.unsubscribed ? new Date(createdAt.getTime() + 3 * 86_400_000) : null,
        sequenceStep: l.optIn ? Math.min(3, Math.floor(l.daysAgo / 5)) : 0,
        prescriberCode: l.prescriber ? "CABEX26" : null,
        nextFollowUpAt:
          l.stage === "QUOTE" || l.stage === "MEETING"
            ? new Date(Date.now() + 3 * 86_400_000)
            : null,
        createdAt,
      },
    });
    if (l.score !== undefined)
      await db.publicDiagnostic.create({
        data: {
          leadId: lead.id,
          answers: {},
          score: l.score,
          sector: l.sector,
          headcount: l.headcount,
          createdAt,
        },
      });
    if (l.optIn)
      await db.consent.create({
        data: {
          email: l.email,
          purpose: "marketing",
          version: "1",
          granted: true,
          source: l.source,
          createdAt,
        },
      });
    if (l.unsubscribed) {
      await db.emailSuppression.upsert({
        where: { email: l.email },
        update: {},
        create: { email: l.email, reason: "unsubscribe" },
      });
      await db.consent.create({
        data: {
          email: l.email,
          purpose: "marketing",
          version: "withdrawal",
          granted: false,
          source: "lien-email",
        },
      });
    }
    await db.leadActivity.create({
      data: { leadId: lead.id, kind: "diagnostic", note: `Entrée via ${l.source}`, createdAt },
    });
    for (const note of l.notes ?? [])
      await db.leadActivity.create({ data: { leadId: lead.id, kind: "note", note } });
  }
}
