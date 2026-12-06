import type { Permission } from "@/server/rbac";

import type { Role } from "@/generated/prisma/enums";

export type NavKey =
  | "cockpit"
  | "audit"
  | "plan"
  | "evidence"
  | "reports"
  | "team"
  | "billing"
  | "partner"
  | "portfolio"
  | "metrics"
  | "crm"
  | "referentials"
  | "templates"
  | "journal"
  | "users"
  | "trust";

export type NavItem = {
  key: NavKey;
  href: string;
  label: string;
  permission: Permission;
  /** Restreint l'entrée à certains rôles plateforme (ex. espace partenaire : prescripteurs seuls). */
  roles?: readonly Role[];
};

/** Navigation de l'application ; chaque entrée n'apparaît que si le rôle a la permission (contrôle serveur en plus). */
export const NAV: readonly NavItem[] = [
  { key: "cockpit", href: "/app", label: "Cockpit", permission: "org:read" },
  { key: "audit", href: "/app/audit", label: "Audit", permission: "assessment:read" },
  { key: "plan", href: "/app/plan", label: "Plan d'action", permission: "actions:read" },
  { key: "evidence", href: "/app/preuves", label: "Preuves", permission: "evidence:read" },
  { key: "reports", href: "/app/rapports", label: "Rapports", permission: "reports:read" },
  { key: "trust", href: "/app/confiance", label: "Page de confiance", permission: "trust:manage" },
  { key: "team", href: "/app/equipe", label: "Équipe", permission: "members:read" },
  { key: "billing", href: "/app/abonnement", label: "Abonnement", permission: "billing:read" },
];

/** Espaces Kairn (rôle plateforme du compte, indépendants de l'organisation active). */
export const PLATFORM_NAV: readonly NavItem[] = [
  {
    key: "partner",
    href: "/app/partenaire",
    label: "Espace partenaire",
    permission: "referral:read",
    roles: ["PRESCRIBER"],
  },
  {
    key: "portfolio",
    href: "/app/portefeuille",
    label: "Portefeuille",
    permission: "portfolio:read",
  },
  { key: "metrics", href: "/app/admin", label: "Pilotage", permission: "admin:metrics" },
  { key: "crm", href: "/app/crm", label: "Prospects", permission: "crm:manage" },
  {
    key: "referentials",
    href: "/app/admin/referentiels",
    label: "Référentiels",
    permission: "admin:referentials",
  },
  {
    key: "templates",
    href: "/app/admin/modeles",
    label: "Modèles d'emails",
    permission: "admin:templates",
  },
  { key: "users", href: "/app/admin/utilisateurs", label: "Comptes", permission: "admin:users" },
  {
    key: "journal",
    href: "/app/admin/journal",
    label: "Journal d'audit",
    permission: "admin:audit",
  },
];
