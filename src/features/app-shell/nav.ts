import type { Permission } from "@/server/rbac";

export type NavKey = "cockpit" | "audit" | "plan" | "evidence" | "reports" | "team" | "billing";

export type NavItem = { key: NavKey; href: string; label: string; permission: Permission };

/** Navigation de l'application ; chaque entrée n'apparaît que si le rôle a la permission (contrôle serveur en plus). */
export const NAV: readonly NavItem[] = [
  { key: "cockpit", href: "/app", label: "Cockpit", permission: "org:read" },
  { key: "audit", href: "/app/audit", label: "Audit", permission: "assessment:read" },
  { key: "plan", href: "/app/plan", label: "Plan d'action", permission: "actions:read" },
  { key: "evidence", href: "/app/preuves", label: "Preuves", permission: "evidence:read" },
  { key: "reports", href: "/app/rapports", label: "Rapports", permission: "reports:read" },
  { key: "team", href: "/app/equipe", label: "Équipe", permission: "members:read" },
  { key: "billing", href: "/app/abonnement", label: "Abonnement", permission: "billing:read" },
];
