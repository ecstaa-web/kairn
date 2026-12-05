/** Calendrier des relances après un échec de paiement (jours écoulés depuis le premier échec). */
export const DUNNING_STEPS = [
  { step: 1, day: 0, template: "payment-failed" },
  { step: 2, day: 3, template: "payment-reminder" },
  { step: 3, day: 7, template: "payment-final-notice" },
] as const;

/** Passage en lecture seule (suspension douce) : jamais de suppression de données. */
export const SUSPEND_AFTER_DAYS = 14;

/**
 * Décide l'action du jour pour un abonnement impayé. Après une interruption du job, on n'envoie
 * que la relance due la plus récente : pas de rafale de trois emails le même jour.
 */
export function dunningDecision(input: { pastDueSince: Date; step: number; now: Date }): {
  sendStep: number | null;
  suspend: boolean;
} {
  const elapsedDays = (input.now.getTime() - input.pastDueSince.getTime()) / 86_400_000;
  const due = DUNNING_STEPS.filter((s) => elapsedDays >= s.day).at(-1);
  return {
    sendStep: due && due.step > input.step ? due.step : null,
    suspend: elapsedDays >= SUSPEND_AFTER_DAYS,
  };
}
