import "server-only";
import { z } from "zod";
import { getPlans } from "@/content/load";
import { assertCan } from "@/server/auth/guard";
import { audit } from "@/server/audit-log";
import type { Ctx } from "@/server/auth/context";
import { planPricing, type BillingInterval } from "./pricing";

type BillingCtx = Pick<Ctx, "tdb" | "role" | "user" | "org">;

/** Ce dont la facturation a besoin chez le prestataire de paiement (Stripe en production, faux en test). */
export type BillingGateway = {
  createCustomer(input: {
    organizationId: string;
    name: string;
    email: string;
  }): Promise<{ id: string }>;
  createCheckout(input: {
    customerId: string;
    organizationId: string;
    planKey: string;
    planName: string;
    interval: BillingInterval;
    recurringCents: number;
    setupCents: number;
    currency: string;
    successUrl: string;
    cancelUrl: string;
  }): Promise<{ url: string }>;
  createPortal(input: { customerId: string; returnUrl: string }): Promise<{ url: string }>;
};

const checkoutSchema = z.object({
  planKey: z.string().min(1).max(40),
  interval: z.enum(["month", "year"]),
});

/** Offres ouvertes à l'organisation : celle de sa tranche d'effectif et les offres supérieures. */
export function eligiblePlans(headcount: number) {
  const plans = getPlans().plans;
  const index = plans.findIndex(
    (p) => headcount >= p.headcount.min && headcount <= p.headcount.max,
  );
  return index === -1 ? plans.slice(-1) : plans.slice(index);
}

export async function getBillingOverview(ctx: BillingCtx) {
  assertCan(ctx, "billing:read");
  const [subscription, invoices] = await Promise.all([
    ctx.tdb.subscription.findFirst(),
    ctx.tdb.invoice.findMany({ orderBy: { issuedAt: "desc" }, take: 24 }),
  ]);
  return { subscription, invoices };
}

/** Démarre une souscription : client Stripe créé une fois, session Checkout avec frais d'installation. */
export async function startCheckout(
  ctx: BillingCtx,
  gateway: BillingGateway,
  raw: unknown,
  appUrl: string,
) {
  assertCan(ctx, "billing:manage");
  const input = checkoutSchema.parse(raw);
  const catalogue = getPlans();
  const plan = eligiblePlans(ctx.org.headcount).find((p) => p.key === input.planKey);
  if (!plan)
    return { ok: false as const, error: "Cette offre ne correspond pas à votre effectif." };
  const current = await ctx.tdb.subscription.findFirst();
  if (current && ["ACTIVE", "TRIALING", "PAST_DUE"].includes(current.status))
    return {
      ok: false as const,
      error: "Un abonnement est déjà en cours : gérez-le depuis l'espace de paiement.",
    };

  let customerId = current?.stripeCustomerId ?? null;
  if (!customerId) {
    customerId = (
      await gateway.createCustomer({
        organizationId: ctx.org.id,
        name: ctx.org.name,
        email: ctx.user.email,
      })
    ).id;
  }
  await ctx.tdb.subscription.upsert({
    where: { organizationId: ctx.org.id },
    create: {
      organizationId: ctx.org.id,
      planKey: plan.key,
      interval: input.interval,
      status: "INCOMPLETE",
      stripeCustomerId: customerId,
    },
    update: { planKey: plan.key, interval: input.interval, stripeCustomerId: customerId },
  });
  const pricing = planPricing(plan, input.interval, catalogue.annualDiscountMonths);
  // Une installation n'est facturée qu'une fois : pas lors d'une reprise après résiliation.
  const setupCents = current?.stripeSubscriptionId ? 0 : pricing.setupCents;
  const { url } = await gateway.createCheckout({
    customerId,
    organizationId: ctx.org.id,
    planKey: plan.key,
    planName: plan.name,
    interval: input.interval,
    recurringCents: pricing.recurringCents,
    setupCents,
    currency: catalogue.currency.toLowerCase(),
    successUrl: `${appUrl}/app/abonnement?retour=succes`,
    cancelUrl: `${appUrl}/app/abonnement?retour=annule`,
  });
  await audit({
    action: "billing.checkout_started",
    organizationId: ctx.org.id,
    actorId: ctx.user.id,
    metadata: { planKey: plan.key, interval: input.interval },
  });
  return { ok: true as const, url };
}

export async function openPortal(ctx: BillingCtx, gateway: BillingGateway, appUrl: string) {
  assertCan(ctx, "billing:manage");
  const sub = await ctx.tdb.subscription.findFirst();
  if (!sub?.stripeCustomerId)
    return { ok: false as const, error: "Aucun moyen de paiement enregistré." };
  const { url } = await gateway.createPortal({
    customerId: sub.stripeCustomerId,
    returnUrl: `${appUrl}/app/abonnement`,
  });
  await audit({
    action: "billing.portal_opened",
    organizationId: ctx.org.id,
    actorId: ctx.user.id,
  });
  return { ok: true as const, url };
}
