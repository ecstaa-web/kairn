import "server-only";
import type Stripe from "stripe";
import { db } from "@/server/db";
import { audit } from "@/server/audit-log";
import { logger } from "@/server/logger";
import type { Prisma, SubscriptionStatus } from "@/generated/prisma/client";

type Tx = Prisma.TransactionClient;

const STATUS: Record<Stripe.Subscription.Status, SubscriptionStatus> = {
  active: "ACTIVE",
  trialing: "TRIALING",
  past_due: "PAST_DUE",
  unpaid: "PAST_DUE",
  canceled: "CANCELED",
  incomplete: "INCOMPLETE",
  incomplete_expired: "CANCELED",
  paused: "SUSPENDED",
};

const idOf = (v: string | { id: string } | null | undefined) =>
  typeof v === "string" ? v : (v?.id ?? null);

/** Organisation concernée : métadonnée posée à la création, sinon client Stripe connu. */
async function findOrgId(
  tx: Tx,
  meta: Stripe.Metadata | null | undefined,
  customerId: string | null,
) {
  if (meta?.organizationId) {
    const org = await tx.organization.findUnique({
      where: { id: meta.organizationId },
      select: { id: true },
    });
    if (org) return org.id;
  }
  if (!customerId) return null;
  const sub = await tx.subscription.findUnique({
    where: { stripeCustomerId: customerId },
    select: { organizationId: true },
  });
  return sub?.organizationId ?? null;
}

/** Fin de période : portée par les éléments d'abonnement dans les versions récentes de l'API. */
function periodEnd(sub: Stripe.Subscription): Date | null {
  const ts =
    sub.items?.data?.[0]?.current_period_end ??
    (sub as unknown as { current_period_end?: number }).current_period_end;
  return ts ? new Date(ts * 1000) : null;
}

async function reactivate(tx: Tx, organizationId: string) {
  await tx.organization.updateMany({
    where: { id: organizationId, status: "SUSPENDED" },
    data: { status: "ACTIVE", readOnlySince: null },
  });
}

/** Commission du prescripteur sur le montant HT encaissé, une seule fois par mois et par client. */
async function recordCommission(tx: Tx, organizationId: string, invoice: Stripe.Invoice) {
  const org = await tx.organization.findUnique({
    where: { id: organizationId },
    select: {
      referral: {
        select: { id: true, prescriber: { select: { id: true, commissionRate: true } } },
      },
    },
  });
  const referral = org?.referral;
  if (!referral) return;
  const base = invoice.total_excluding_tax ?? invoice.subtotal_excluding_tax ?? invoice.amount_paid;
  if (base <= 0) return;
  const period = new Date(invoice.created * 1000).toISOString().slice(0, 7);
  const amountCents = Math.round(base * referral.prescriber.commissionRate);
  const existing = await tx.commission.findUnique({
    where: { referralId_period: { referralId: referral.id, period } },
  });
  if (existing) {
    // Deux factures le même mois (installation + premier mois, changement d'offre) : on cumule.
    await tx.commission.update({
      where: { id: existing.id },
      data: { baseCents: { increment: base }, amountCents: { increment: amountCents } },
    });
  } else {
    await tx.commission.create({
      data: {
        prescriberId: referral.prescriber.id,
        referralId: referral.id,
        period,
        baseCents: base,
        amountCents,
      },
    });
  }
}

async function apply(tx: Tx, event: Stripe.Event): Promise<string | null> {
  switch (event.type) {
    case "checkout.session.completed": {
      const s = event.data.object;
      if (s.mode !== "subscription") return null;
      const organizationId = await findOrgId(tx, s.metadata, idOf(s.customer));
      if (!organizationId) return null;
      await tx.subscription.upsert({
        where: { organizationId },
        create: {
          organizationId,
          planKey: s.metadata?.planKey ?? "essentiel",
          interval: s.metadata?.interval ?? "month",
          status: "ACTIVE",
          stripeCustomerId: idOf(s.customer),
          stripeSubscriptionId: idOf(s.subscription),
        },
        update: {
          planKey: s.metadata?.planKey ?? undefined,
          interval: s.metadata?.interval ?? undefined,
          status: "ACTIVE",
          stripeCustomerId: idOf(s.customer),
          stripeSubscriptionId: idOf(s.subscription),
          pastDueSince: null,
          dunningStep: 0,
        },
      });
      await reactivate(tx, organizationId);
      const org = await tx.organization.findUnique({
        where: { id: organizationId },
        select: { referralId: true },
      });
      if (org?.referralId)
        await tx.referral.updateMany({
          where: { id: org.referralId, status: { in: ["CLICKED", "SIGNED_UP"] } },
          data: { status: "CONVERTED", convertedAt: new Date() },
        });
      return organizationId;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const sub = event.data.object;
      const organizationId = await findOrgId(tx, sub.metadata, idOf(sub.customer));
      if (!organizationId) return null;
      const status: SubscriptionStatus =
        event.type === "customer.subscription.deleted"
          ? "CANCELED"
          : (STATUS[sub.status] ?? "INCOMPLETE");
      await tx.subscription.upsert({
        where: { organizationId },
        create: {
          organizationId,
          planKey: sub.metadata?.planKey ?? "essentiel",
          interval: sub.metadata?.interval ?? "month",
          status,
          stripeCustomerId: idOf(sub.customer),
          stripeSubscriptionId: sub.id,
          currentPeriodEnd: periodEnd(sub),
        },
        update: {
          status,
          stripeSubscriptionId: sub.id,
          currentPeriodEnd: periodEnd(sub),
          ...(sub.metadata?.planKey ? { planKey: sub.metadata.planKey } : {}),
          ...(sub.metadata?.interval ? { interval: sub.metadata.interval } : {}),
        },
      });
      if (status === "CANCELED" && event.type === "customer.subscription.deleted") {
        const referral = await tx.organization.findUnique({
          where: { id: organizationId },
          select: { referralId: true },
        });
        if (referral?.referralId)
          await tx.referral.updateMany({
            where: { id: referral.referralId, status: "CONVERTED" },
            data: { status: "CHURNED" },
          });
      }
      return organizationId;
    }
    case "invoice.paid": {
      const inv = event.data.object;
      const organizationId = await findOrgId(tx, inv.metadata, idOf(inv.customer));
      if (!organizationId || !inv.id) return null;
      await tx.invoice.upsert({
        where: { stripeInvoiceId: inv.id },
        create: {
          organizationId,
          stripeInvoiceId: inv.id,
          number: inv.number,
          amountCents: inv.amount_paid,
          currency: inv.currency,
          status: "paid",
          hostedUrl: inv.hosted_invoice_url ?? null,
          pdfUrl: inv.invoice_pdf ?? null,
          issuedAt: new Date(inv.created * 1000),
        },
        update: {
          status: "paid",
          amountCents: inv.amount_paid,
          hostedUrl: inv.hosted_invoice_url ?? null,
          pdfUrl: inv.invoice_pdf ?? null,
        },
      });
      await tx.subscription.updateMany({
        where: { organizationId, status: { in: ["PAST_DUE", "SUSPENDED", "INCOMPLETE"] } },
        data: { status: "ACTIVE", pastDueSince: null, dunningStep: 0 },
      });
      await reactivate(tx, organizationId);
      await recordCommission(tx, organizationId, inv);
      return organizationId;
    }
    case "invoice.payment_failed": {
      const inv = event.data.object;
      const organizationId = await findOrgId(tx, inv.metadata, idOf(inv.customer));
      if (!organizationId) return null;
      const sub = await tx.subscription.findUnique({ where: { organizationId } });
      if (!sub) return null;
      await tx.subscription.update({
        where: { organizationId },
        data: {
          status: "PAST_DUE",
          pastDueSince: sub.pastDueSince ?? new Date(event.created * 1000),
        },
      });
      return organizationId;
    }
    default:
      return null;
  }
}

/**
 * Traite un événement Stripe déjà authentifié (signature vérifiée par l'appelant).
 * Idempotent : l'identifiant d'événement est enregistré dans la même transaction que ses effets,
 * un second envoi (Stripe réessaie) ne produit rien.
 */
export async function handleStripeEvent(
  event: Stripe.Event,
): Promise<"processed" | "duplicate" | "ignored"> {
  const outcome = await db.$transaction(async (tx) => {
    const inserted =
      await tx.$executeRaw`INSERT INTO "StripeEvent" (id, type) VALUES (${event.id}, ${event.type}) ON CONFLICT (id) DO NOTHING`;
    if (inserted === 0) return { kind: "duplicate" as const };
    const organizationId = await apply(tx, event);
    if (organizationId)
      await audit(
        {
          action: `billing.${event.type}`,
          organizationId,
          targetType: "StripeEvent",
          targetId: event.id,
        },
        tx,
      );
    return { kind: organizationId ? ("processed" as const) : ("ignored" as const) };
  });
  if (outcome.kind !== "processed")
    logger.info({ event: event.id, type: event.type, outcome: outcome.kind }, "stripe webhook");
  return outcome.kind;
}
