/**
 * Textes de consentement versionnés. Toute modification du texte impose une nouvelle version :
 * le registre des consentements (table Consent) conserve la version acceptée et l'horodatage.
 */
export const CONSENTS = {
  diagnosticReport: {
    purpose: "diagnostic_report",
    version: "2026-12-05",
    text: "J'accepte que Kairn utilise mon adresse email pour m'envoyer le résultat de ce diagnostic.",
  },
  marketing: {
    purpose: "marketing",
    version: "2026-12-05",
    text: "J'accepte de recevoir des conseils et actualités de Kairn (au plus deux emails par mois, désinscription en un clic).",
  },
  terms: {
    purpose: "terms",
    version: "2026-12-05",
    text: "J'accepte les conditions générales et la politique de confidentialité.",
  },
} as const;
