import { NextResponse } from "next/server";
import { verifyStripeWebhook } from "@/features/billing/stripe";
import { handleStripeEvent } from "@/features/billing/webhook";

export const runtime = "nodejs";

/** Point d'entrée des webhooks Stripe : corps brut, signature vérifiée, traitement idempotent. */
export async function POST(request: Request) {
  const body = await request.text();
  if (body.length > 1_000_000) return new NextResponse("Trop volumineux", { status: 413 });
  const event = verifyStripeWebhook(body, request.headers.get("stripe-signature"));
  if (!event) return new NextResponse("Signature invalide", { status: 400 });
  const outcome = await handleStripeEvent(event);
  return NextResponse.json({ received: true, outcome });
}
