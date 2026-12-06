import "server-only";
import { notFound } from "next/navigation";
import { getSession, type SessionWithUser } from "@/server/auth/session";
import { mfaRequirement } from "@/server/auth/authenticate";
import { requireUser } from "@/server/auth/context";
import { ForbiddenError } from "@/server/auth/guard";
import { can, type Permission } from "@/server/rbac";
import type { Role } from "@/generated/prisma/enums";

/**
 * Contexte des espaces « plateforme » (prescripteur, consultant, administration) :
 * aucune organisation active, le rôle est celui du compte (`platformRole`).
 */
export type PlatformCtx = {
  session: SessionWithUser;
  user: SessionWithUser["user"];
  role: Role;
};

/** Pour les pages : 404 si le rôle plateforme n'a pas la permission (rien n'est divulgué). */
export async function requirePlatform(permission: Permission): Promise<PlatformCtx> {
  const session = await requireUser();
  const role = session.user.platformRole;
  if (!role || !can(role, permission)) notFound();
  return { session, user: session.user, role };
}

/** Pour les Server Actions et routes : lève ForbiddenError au lieu de rediriger. */
export async function platformCtxOrThrow(permission: Permission): Promise<PlatformCtx> {
  const session = await getSession();
  if (!session) throw new ForbiddenError();
  const mfa = mfaRequirement(session.user);
  if (mfa === "enroll" || (mfa === "verify" && !session.mfaVerifiedAt)) throw new ForbiddenError();
  const role = session.user.platformRole;
  if (!role || !can(role, permission)) throw new ForbiddenError();
  return { session, user: session.user, role };
}

/** Garde pure pour les services (testable sans Next). */
export function assertPlatform(ctx: { role: Role | null }, permission: Permission): void {
  if (!ctx.role || !can(ctx.role, permission)) throw new ForbiddenError();
}
