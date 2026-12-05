import type { Role } from "@/generated/prisma/enums";

export const PERMISSIONS = [
  "org:read",
  "org:update",
  "org:export",
  "org:delete",
  "members:read",
  "members:manage",
  "assessment:read",
  "assessment:answer",
  "assessment:validate",
  "evidence:read",
  "evidence:upload",
  "evidence:delete",
  "actions:read",
  "actions:update",
  "actions:validate",
  "reports:read",
  "reports:generate",
  "reports:share",
  "billing:read",
  "billing:manage",
  "trust:manage",
  "sharing:manage",
  "portfolio:read",
  "referral:read",
  "crm:manage",
  "admin:referentials",
  "admin:users",
  "admin:audit",
  "admin:plans",
  "admin:metrics",
  "admin:templates",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const CLIENT_CONTRIBUTOR: readonly Permission[] = [
  "org:read",
  "members:read",
  "assessment:read",
  "assessment:answer",
  "evidence:read",
  "evidence:upload",
  "actions:read",
  "actions:update",
  "reports:read",
];

const CLIENT_OWNER: readonly Permission[] = [
  ...CLIENT_CONTRIBUTOR,
  "org:update",
  "org:export",
  "org:delete",
  "members:manage",
  "evidence:delete",
  "reports:generate",
  "reports:share",
  "billing:read",
  "billing:manage",
  "trust:manage",
  "sharing:manage",
];

const CONSULTANT: readonly Permission[] = [
  "org:read",
  "members:read",
  "assessment:read",
  "assessment:answer",
  "assessment:validate",
  "evidence:read",
  "evidence:upload",
  "actions:read",
  "actions:update",
  "actions:validate",
  "reports:read",
  "reports:generate",
  "reports:share",
  "portfolio:read",
];

/** Le prescripteur n'a aucun droit sur les données de conformité d'un client (voir sharing). */
const PRESCRIBER: readonly Permission[] = ["referral:read"];

export const ROLE_PERMISSIONS: Record<Role, ReadonlySet<Permission>> = {
  SUPER_ADMIN: new Set(PERMISSIONS),
  CONSULTANT: new Set(CONSULTANT),
  CLIENT_OWNER: new Set(CLIENT_OWNER),
  CLIENT_CONTRIBUTOR: new Set(CLIENT_CONTRIBUTOR),
  PRESCRIBER: new Set(PRESCRIBER),
};

export function can(role: Role | null | undefined, permission: Permission): boolean {
  if (!role) return false;
  return ROLE_PERMISSIONS[role].has(permission);
}

export const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: "Super administrateur",
  CONSULTANT: "Consultant",
  CLIENT_OWNER: "Dirigeant",
  CLIENT_CONTRIBUTOR: "Contributeur",
  PRESCRIBER: "Prescripteur",
};

/** Rôles devant obligatoirement activer la double authentification (TOTP). */
export const MFA_REQUIRED_ROLES: ReadonlySet<Role> = new Set(["SUPER_ADMIN", "CONSULTANT"]);
