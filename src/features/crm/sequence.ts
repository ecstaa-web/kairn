import type { LeadStage } from "@/generated/prisma/enums";

/** Étapes du pipeline commercial, dans l'ordre. */
export const STAGES: readonly LeadStage[] = ["NEW", "CONTACTED", "MEETING", "QUOTE", "WON", "LOST"];

export const STAGE_LABELS: Record<LeadStage, string> = {
  NEW: "Nouveau",
  CONTACTED: "Contacté",
  MEETING: "Rendez-vous",
  QUOTE: "Proposition",
  WON: "Gagné",
  LOST: "Perdu",
};

/**
 * Séquence de suivi après un diagnostic gratuit : trois emails espacés, envoyés seulement
 * avec consentement marketing, jamais après désinscription, et arrêtés dès qu'un échange
 * commercial a lieu (rendez-vous, proposition, issue).
 */
export const SEQUENCE = [
  { step: 1, afterDays: 2, template: "sequence.1" },
  { step: 2, afterDays: 6, template: "sequence.2" },
  { step: 3, afterDays: 13, template: "sequence.3" },
] as const;

export type SequenceLead = {
  createdAt: Date;
  stage: LeadStage;
  marketingOptIn: boolean;
  unsubscribedAt: Date | null;
  sequenceStep: number;
};

export function nextSequenceStep(lead: SequenceLead, now: Date, suppressed = false) {
  if (!lead.marketingOptIn || lead.unsubscribedAt || suppressed) return null;
  if (lead.stage !== "NEW" && lead.stage !== "CONTACTED") return null;
  const next = SEQUENCE.find((s) => s.step === lead.sequenceStep + 1);
  if (!next) return null;
  const due = lead.createdAt.getTime() + next.afterDays * 86_400_000;
  return now.getTime() >= due ? next : null;
}

/** Modèles par défaut (modifiables par l'administration, table EmailTemplate). */
export const DEFAULT_TEMPLATES: Record<string, { subject: string; body: string }> = {
  "sequence.1": {
    subject: "{{entreprise}} : vos trois priorités de conformité",
    body: "Bonjour {{prenom}},\n\nVous avez réalisé le diagnostic Kairn il y a quelques jours. Les trois actions prioritaires qu'il a identifiées restent le moyen le plus rapide de gagner des points : elles demandent rarement plus d'une demi-journée.\n\nSi vous voulez les traiter avec méthode, l'audit complet transforme chaque réponse en plan d'action daté.\n\nBonne journée,\nL'équipe Kairn",
  },
  "sequence.2": {
    subject: "Facturation électronique : où en est {{entreprise}} ?",
    body: "Bonjour {{prenom}},\n\nLa réforme de la facturation électronique impose de choisir une plateforme agréée et d'adapter vos processus. Le calendrier officiel évolue : vérifiez toujours les échéances sur les sources publiques.\n\nKairn suit pour vous les étapes à franchir et les justificatifs à conserver.\n\nL'équipe Kairn",
  },
  "sequence.3": {
    subject: "Un dernier mot sur votre diagnostic",
    body: "Bonjour {{prenom}},\n\nC'est notre dernier message sur ce sujet. Si le moment n'est pas le bon, aucun problème : votre diagnostic reste disponible et vous pouvez nous écrire quand vous le souhaitez.\n\nL'équipe Kairn",
  },
};

/** Remplace les variables {{prenom}} et {{entreprise}} ; aucune autre syntaxe n'est interprétée. */
export function fillTemplate(text: string, vars: { prenom: string; entreprise: string }): string {
  return text.replace(
    /\{\{\s*(prenom|entreprise)\s*\}\}/g,
    (_, k: "prenom" | "entreprise") => vars[k],
  );
}
