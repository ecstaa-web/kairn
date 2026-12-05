import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { db } from "@/server/db";
import { getSession, type SessionWithUser } from "@/server/auth/session";
import { mfaRequirement } from "@/server/auth/authenticate";
import { can, type Permission } from "@/server/rbac";
import { tenantDb, type TenantDb } from "@/server/tenant";
import type { Organization, Role } from "@/generated/prisma/client";

export class ForbiddenError extends Error {
  constructor(message = "Accès refusé") {
    super(message);
    this.name = "ForbiddenError";
  }
}

/** Rôle effectif d'un utilisateur sur une organisation (null = aucun accès). */
export async function resolveOrgRole(
  user: { id: string; platformRole: Role | null },
  organizationId: string,
): Promise<Role | null> {
  if (user.platformRole === "SUPER_ADMIN") return "SUPER_ADMIN";
  const membership = await db.membership.findUnique({
    where: { userId_organizationId: { userId: user.id, organizationId } },
  });
  if (membership) return membership.role;
  if (user.platformRole === "CONSULTANT") {
    const assigned = await db.consultantAssignment.findUnique({
      where: { consultantId_organizationId: { consultantId: user.id, organizationId } },
    });
    if (assigned) return "CONSULTANT";
  }
  return null;
}

export type Ctx = {
  session: SessionWithUser;
  user: SessionWithUser["user"];
  org: Organization;
  role: Role;
  tdb: TenantDb;
};

/** Session authentifiée et double authentification satisfaite, sinon redirection. */
export const requireUser = cache(async (): Promise<SessionWithUser> => {
  const session = await getSession();
  if (!session) redirect("/connexion");
  const mfa = mfaRequirement(session.user);
  if (mfa === "enroll") redirect("/connexion/double-authentification/activer");
  if (mfa === "verify" && !session.mfaVerifiedAt) redirect("/connexion/double-authentification");
  return session;
});

/** Organisations accessibles (appartenances + portefeuille consultant ; toutes pour le super admin). */
export async function accessibleOrganizations(user: { id: string; platformRole: Role | null }) {
  if (user.platformRole === "SUPER_ADMIN") {
    return db.organization.findMany({ orderBy: { name: "asc" }, take: 200 });
  }
  return db.organization.findMany({
    where: {
      OR: [
        { memberships: { some: { userId: user.id } } },
        { assignments: { some: { consultantId: user.id } } },
      ],
    },
    orderBy: { name: "asc" },
  });
}

/**
 * Contexte d'exécution d'une requête applicative : organisation active vérifiée,
 * rôle effectif et client Prisma restreint à l'organisation.
 */
export const getCtx = cache(async (): Promise<Ctx | null> => {
  const session = await requireUser();
  let orgId = session.activeOrgId;
  let role = orgId ? await resolveOrgRole(session.user, orgId) : null;
  if (!orgId || !role) {
    const first = (await accessibleOrganizations(session.user))[0];
    if (!first) return null;
    orgId = first.id;
    role = await resolveOrgRole(session.user, orgId);
    await db.session.update({ where: { id: session.id }, data: { activeOrgId: orgId } });
  }
  if (!role) return null;
  const org = await db.organization.findUniqueOrThrow({ where: { id: orgId } });
  return { session, user: session.user, org, role, tdb: tenantDb(org.id) };
});

/** Contexte obligatoire avec contrôle de permission (404 pour ne rien divulguer). */
export async function requireCtx(permission?: Permission): Promise<Ctx> {
  const ctx = await getCtx();
  if (!ctx) redirect("/app/bienvenue");
  if (permission && !can(ctx.role, permission)) notFound();
  return ctx;
}

/** Variante pour Server Actions et route handlers : lève une erreur au lieu de rediriger. */
export function assertCan(ctx: Pick<Ctx, "role">, permission: Permission): void {
  if (!can(ctx.role, permission)) throw new ForbiddenError();
}
