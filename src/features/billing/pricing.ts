export type BillingInterval = "month" | "year";

export type Pricing = {
  /** Montant HT prélevé à chaque échéance (mois ou année). */
  recurringCents: number;
  /** Frais d'installation HT, facturés une fois à la souscription. */
  setupCents: number;
  /** Équivalent mensuel, pour l'affichage uniquement (arrondi au centime). */
  monthlyEquivalentCents: number;
  /** Coût HT d'une année d'abonnement, hors installation. */
  yearlyCents: number;
};

/**
 * Source unique des montants (vitrine, Checkout, factures) : on ne multiplie jamais un prix
 * mensuel arrondi, on part du catalogue en centimes.
 */
export function planPricing(
  plan: { monthly: number; setup: number },
  interval: BillingInterval,
  freeMonths: number,
): Pricing {
  if (interval !== "month" && interval !== "year")
    throw new Error(`Intervalle inconnu : ${String(interval)}`);
  if (!Number.isInteger(freeMonths) || freeMonths < 0 || freeMonths > 6)
    throw new Error("Remise annuelle invalide.");
  const monthlyCents = Math.round(plan.monthly * 100);
  const setupCents = Math.round(plan.setup * 100);
  if (interval === "month")
    return {
      recurringCents: monthlyCents,
      setupCents,
      monthlyEquivalentCents: monthlyCents,
      yearlyCents: monthlyCents * 12,
    };
  const yearlyCents = monthlyCents * (12 - freeMonths);
  return {
    recurringCents: yearlyCents,
    setupCents,
    monthlyEquivalentCents: Math.round(yearlyCents / 12),
    yearlyCents,
  };
}
