import { can, type Permission } from "@/server/rbac";
import type { OrgStatus, Role } from "@/generated/prisma/enums";

/** Garde de permission sans dépendance à Next (utilisable par les services, le worker et le seed). */
export class ForbiddenError extends Error {
  constructor(message = "Accès refusé") {
    super(message);
    this.name = "ForbiddenError";
  }
}

/** Organisation suspendue (impayé) : les données restent consultables, rien ne peut être modifié. */
export class ReadOnlyError extends ForbiddenError {
  constructor() {
    super("Votre espace est en lecture seule : régularisez l'abonnement pour reprendre la main.");
    this.name = "ReadOnlyError";
  }
}

/**
 * Permissions qui restent ouvertes en suspension douce : tout consulter, exporter ses données,
 * supprimer son organisation (droit RGPD) et régulariser le paiement.
 */
const ALLOWED_WHEN_SUSPENDED = new Set<Permission>([
  "org:read",
  "org:export",
  "org:delete",
  "members:read",
  "assessment:read",
  "evidence:read",
  "actions:read",
  "reports:read",
  "billing:read",
  "billing:manage",
  "portfolio:read",
  "referral:read",
]);

type GuardCtx = { role: Role; org?: { status: OrgStatus } };

/** Même règle qu'`assertCan`, sans lever d'erreur : pour afficher ou masquer une commande. */
export function allowed(ctx: GuardCtx, permission: Permission): boolean {
  if (!can(ctx.role, permission)) return false;
  return !(ctx.org?.status === "SUSPENDED" && !ALLOWED_WHEN_SUSPENDED.has(permission));
}

/** Variante pour services, Server Actions et route handlers : lève une erreur au lieu de rediriger. */
export function assertCan(ctx: GuardCtx, permission: Permission): void {
  if (!can(ctx.role, permission)) throw new ForbiddenError();
  if (ctx.org?.status === "SUSPENDED" && !ALLOWED_WHEN_SUSPENDED.has(permission))
    throw new ReadOnlyError();
}
