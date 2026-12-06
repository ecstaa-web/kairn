import type { Metadata } from "next";
import { requireCtx } from "@/server/auth/context";
import { allowed } from "@/server/auth/guard";
import { getPlans } from "@/content/load";
import { eligiblePlans, getBillingOverview } from "@/features/billing/service";
import { planPricing } from "@/features/billing/pricing";
import { billingConfigured } from "@/features/billing/stripe";
import { BillingCenter } from "@/features/billing/ui/billing-center";
import { openPortalAction, startCheckoutAction } from "./actions";
import { getT } from "@/i18n/server";

export const metadata: Metadata = { title: "Abonnement" };

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ retour?: string }>;
}) {
  const ctx = await requireCtx("billing:read");
  const { retour } = await searchParams;
  const { subscription, invoices } = await getBillingOverview(ctx);
  const catalogue = getPlans();
  const plans = eligiblePlans(ctx.org.headcount).map((p) => ({
    key: p.key,
    name: p.name,
    pitch: p.pitch,
    features: p.features,
    headcount: `${p.headcount.min} à ${p.headcount.max} salariés`,
    month: planPricing(p, "month", catalogue.annualDiscountMonths),
    year: planPricing(p, "year", catalogue.annualDiscountMonths),
  }));
  const current = subscription
    ? catalogue.plans.find((p) => p.key === subscription.planKey)
    : undefined;
  return (
    <div className="mx-auto max-w-[1240px]">
      <header className="mb-8">
        <h1 className="text-h1">{(await getT()).app.nav.billing}.</h1>
        <p className="text-lead mt-2">Votre offre, vos factures et votre moyen de paiement.</p>
      </header>
      <BillingCenter
        status={subscription?.status ?? null}
        planName={current?.name ?? null}
        interval={subscription?.interval === "year" ? "year" : "month"}
        currentPeriodEnd={subscription?.currentPeriodEnd?.toISOString() ?? null}
        pastDueSince={subscription?.pastDueSince?.toISOString() ?? null}
        suspended={ctx.org.status === "SUSPENDED"}
        hasCustomer={Boolean(subscription?.stripeCustomerId)}
        plans={plans}
        freeMonths={catalogue.annualDiscountMonths}
        invoices={invoices.map((i) => ({
          id: i.id,
          number: i.number,
          amountCents: i.amountCents,
          currency: i.currency,
          issuedAt: i.issuedAt.toISOString(),
          hostedUrl: i.hostedUrl,
          pdfUrl: i.pdfUrl,
        }))}
        canManage={allowed(ctx, "billing:manage")}
        configured={billingConfigured()}
        isDemo={ctx.org.isDemo}
        returned={retour === "succes" ? "success" : retour === "annule" ? "cancel" : null}
        checkout={startCheckoutAction}
        portal={openPortalAction}
      />
    </div>
  );
}
