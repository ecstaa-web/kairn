"use server";

import { requireCtx } from "@/server/auth/context";
import { env } from "@/config/env";
import { openPortal, startCheckout } from "@/features/billing/service";
import { stripeClient, stripeGateway } from "@/features/billing/stripe";
import { logger } from "@/server/logger";

const NOT_CONFIGURED = {
  ok: false as const,
  error:
    "Le paiement en ligne n'est pas configuré sur cette instance (clé Stripe de test absente).",
};

export async function startCheckoutAction(input: { planKey: string; interval: string }) {
  const ctx = await requireCtx("billing:manage");
  const stripe = stripeClient();
  if (!stripe) return NOT_CONFIGURED;
  try {
    return await startCheckout(ctx, stripeGateway(stripe), input, env().APP_URL);
  } catch (err) {
    logger.error({ err: err instanceof Error ? err.message : String(err) }, "checkout");
    return {
      ok: false as const,
      error: "Le service de paiement ne répond pas. Réessayez dans un instant.",
    };
  }
}

export async function openPortalAction() {
  const ctx = await requireCtx("billing:manage");
  const stripe = stripeClient();
  if (!stripe) return NOT_CONFIGURED;
  try {
    return await openPortal(ctx, stripeGateway(stripe), env().APP_URL);
  } catch (err) {
    logger.error({ err: err instanceof Error ? err.message : String(err) }, "portal");
    return {
      ok: false as const,
      error: "Le service de paiement ne répond pas. Réessayez dans un instant.",
    };
  }
}
