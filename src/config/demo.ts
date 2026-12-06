/**
 * Comptes de la démonstration (données FICTIVES). Le secret TOTP est public par construction :
 * il ne protège que des comptes de démo et ne doit jamais servir en production.
 */
export const DEMO_PASSWORD = "Kairn-demo-2026";
export const DEMO_TOTP_SECRET = "KVKFKRCPNZQUYMLXOVYDSQKJKZDTSRLD";

export const DEMO_ACCOUNTS = [
  {
    email: "dirigeant@mecanova.example",
    label: "Dirigeant",
    detail: "Mécanova Industrie, 160 salariés",
  },
  { email: "dirigeant@batisud.example", label: "Dirigeant", detail: "Batisud Construction, BTP" },
  {
    email: "contributeur@batisud.example",
    label: "Contributeur",
    detail: "Batisud, droits limités",
  },
  {
    email: "dirigeant@comptapro.example",
    label: "Dirigeant",
    detail: "ComptaPro, cabinet recommandé",
  },
  {
    email: "prescripteur@cabinet-exemple.example",
    label: "Prescripteur",
    detail: "Cabinet Exemple Expertise",
  },
  {
    email: "consultant@kairn.example",
    label: "Consultant Kairn",
    detail: "Portefeuille, double authentification",
  },
  { email: "admin@kairn.example", label: "Administrateur", detail: "Pilotage, CRM, référentiels" },
] as const;
