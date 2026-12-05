import { can, type Permission } from "@/server/rbac";
import type { Role } from "@/generated/prisma/enums";

/** Garde de permission sans dépendance à Next (utilisable par les services, le worker et le seed). */
export class ForbiddenError extends Error {
  constructor(message = "Accès refusé") {
    super(message);
    this.name = "ForbiddenError";
  }
}

/** Variante pour services, Server Actions et route handlers : lève une erreur au lieu de rediriger. */
export function assertCan(ctx: { role: Role }, permission: Permission): void {
  if (!can(ctx.role, permission)) throw new ForbiddenError();
}
