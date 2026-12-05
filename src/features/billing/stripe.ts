import "server-only";
import Stripe from "stripe";
import { env } from "@/config/env";

/** Client Stripe (clé de test uniquement : `env` refuse toute clé qui n'est pas `sk_test_`). */
export function stripeClient(): Stripe | null {
  const key = env().STRIPE_SECRET_KEY;
  return key ? new Stripe(key, { appInfo: { name: "Kairn" }, maxNetworkRetries: 2 }) : null;
}

export function billingConfigured(): boolean {
  return Boolean(env().STRIPE_SECRET_KEY);
}

/**
 * Authentifie un webhook : signature HMAC de Stripe sur le corps brut, horodatage à ± 5 minutes
 * (anti-rejeu). Ne nécessite aucun appel réseau.
 */
export function verifyStripeWebhook(
  rawBody: string,
  signature: string | null,
): Stripe.Event | null {
  const secret = env().STRIPE_WEBHOOK_SECRET;
  if (!secret || !signature) return null;
  try {
    return Stripe.webhooks.constructEvent(rawBody, signature, secret, 300);
  } catch {
    return null;
  }
}

/** Passerelle de facturation adossée à Stripe (mode test). Montants et devise viennent de `plans.yaml`. */
export function stripeGateway(stripe: Stripe): import("./service").BillingGateway {
  return {
    async createCustomer({ organizationId, name, email }) {
      const c = await stripe.customers.create({ name, email, metadata: { organizationId } });
      return { id: c.id };
    },
    async createCheckout(i) {
      const metadata = {
        organizationId: i.organizationId,
        planKey: i.planKey,
        interval: i.interval,
      };
      const session = await stripe.checkout.sessions.create({
        mode: "subscription",
        customer: i.customerId,
        client_reference_id: i.organizationId,
        locale: "fr",
        billing_address_collection: "required",
        tax_id_collection: { enabled: true },
        customer_update: { name: "auto", address: "auto" },
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: i.currency,
              unit_amount: i.recurringCents,
              recurring: { interval: i.interval },
              product_data: { name: `Kairn ${i.planName}`, metadata: { planKey: i.planKey } },
              tax_behavior: "exclusive",
            },
          },
          ...(i.setupCents > 0
            ? [
                {
                  quantity: 1,
                  price_data: {
                    currency: i.currency,
                    unit_amount: i.setupCents,
                    product_data: { name: `Installation Kairn ${i.planName}` },
                    tax_behavior: "exclusive" as const,
                  },
                },
              ]
            : []),
        ],
        metadata,
        subscription_data: { metadata },
        success_url: i.successUrl,
        cancel_url: i.cancelUrl,
      });
      if (!session.url) throw new Error("Stripe n'a pas renvoyé d'URL de paiement.");
      return { url: session.url };
    },
    async createPortal({ customerId, returnUrl }) {
      const p = await stripe.billingPortal.sessions.create({
        customer: customerId,
        return_url: returnUrl,
        locale: "fr",
      });
      return { url: p.url };
    },
  };
}
