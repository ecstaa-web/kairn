/**
 * Identité de la société éditrice. Société fictive : remplacer ces valeurs
 * avant toute mise en production (voir docs/DECISIONS.md D-012).
 */
export const company = {
  productName: "Kairn",
  legalName: "Kairn SAS",
  legalForm: "SAS au capital de 10 000 €",
  siren: "000000000",
  rcs: "RCS Paris (fictif)",
  address: "10 rue de l'Exemple, 75000 Paris",
  publicationDirector: "Direction de Kairn SAS",
  host: "Hébergeur européen à définir (voir docs/DEPLOIEMENT.md)",
  emails: {
    contact: "contact@kairn.example",
    privacy: "dpo@kairn.example",
    security: "securite@kairn.example",
    noReply: "no-reply@kairn.example",
  },
  baseline: "Votre conformité, sous contrôle.",
  promise: "En 30 jours, sachez où vous en êtes, ce qu'il faut corriger et comment le prouver.",
} as const;

export const legalNotices = {
  decisionSupport: "Aide à la décision, ne constitue pas un avis juridique.",
  regulatoryDraft: "Brouillon, à valider par un professionnel.",
  fictionalData: "Données fictives, à titre d'illustration.",
} as const;
