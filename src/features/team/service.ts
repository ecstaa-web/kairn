import "server-only";
import { z } from "zod";
import { db } from "@/server/db";
import { env } from "@/config/env";
import { audit } from "@/server/audit-log";
import { assertCan } from "@/server/auth/guard";
import type { Ctx } from "@/server/auth/context";
import { hashPassword, passwordSchema } from "@/server/auth/password";
import { signedToken, verifySignedToken } from "@/server/security/crypto";
import { rateLimit } from "@/server/security/rate-limit";
import { ROLE_LABELS } from "@/server/rbac";
import { enqueue, QUEUES } from "@/server/jobs/queue";
import { renderEmail } from "@/server/email/render";
import { InvitationEmail } from "@/server/email/templates/invitation";

type TeamCtx = Pick<Ctx, "tdb" | "role" | "user" | "org">;

export const INVITATION_TTL_MS = 7 * 86_400_000;
/** Rôles qu'un client peut attribuer dans son organisation. */
export const INVITABLE_ROLES = ["CLIENT_CONTRIBUTOR", "CLIENT_OWNER"] as const;

const inviteSchema = z.object({
  email: z
    .email("Adresse email invalide")
    .max(254)
    .transform((e) => e.trim().toLowerCase()),
  role: z.enum(INVITABLE_ROLES).default("CLIENT_CONTRIBUTOR"),
});

export type InviteResult = { ok: true; id: string; token: string } | { ok: false; error: string };

/** Invitation à usage unique, valable 7 jours. Le jeton n'est stocké que haché. */
export async function createInvitation(ctx: TeamCtx, raw: unknown): Promise<InviteResult> {
  assertCan(ctx, "members:manage");
  const parsed = inviteSchema.safeParse(raw);
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invitation invalide." };
  const { email, role } = parsed.data;
  const rl = await rateLimit(`invite:${ctx.org.id}`, 30, 86_400_000);
  if (!rl.allowed) return { ok: false, error: "Trop d'invitations aujourd'hui. Réessayez demain." };

  const existingUser = await db.user.findUnique({ where: { email } });
  if (existingUser && (await ctx.tdb.membership.findFirst({ where: { userId: existingUser.id } })))
    return { ok: false, error: "Cette personne fait déjà partie de l'équipe." };

  // Une seule invitation active par adresse : la précédente est révoquée.
  await ctx.tdb.invitation.updateMany({
    where: { email, usedAt: null, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  const { token, tokenHash } = signedToken();
  const inv = await ctx.tdb.invitation.create({
    data: {
      organizationId: ctx.org.id,
      email,
      role,
      tokenHash,
      invitedById: ctx.user.id,
      expiresAt: new Date(Date.now() + INVITATION_TTL_MS),
    },
  });
  await audit({
    action: "member.invited",
    organizationId: ctx.org.id,
    actorId: ctx.user.id,
    targetType: "Invitation",
    targetId: inv.id,
    metadata: { role },
  });
  const { html, text } = await renderEmail(
    InvitationEmail({
      inviter: ctx.user.name,
      org: ctx.org.name,
      role: ROLE_LABELS[role],
      url: `${env().APP_URL}/invitation/${token}`,
    }),
  );
  await enqueue(QUEUES.email, {
    to: email,
    subject: `${ctx.user.name} vous invite à rejoindre ${ctx.org.name} sur Kairn`,
    html,
    text,
  });
  return { ok: true, id: inv.id, token };
}

export async function revokeInvitation(ctx: TeamCtx, id: string): Promise<boolean> {
  assertCan(ctx, "members:manage");
  const res = await ctx.tdb.invitation.updateMany({
    where: { id, usedAt: null, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  if (res.count === 1)
    await audit({
      action: "member.invitation_revoked",
      organizationId: ctx.org.id,
      actorId: ctx.user.id,
      targetType: "Invitation",
      targetId: id,
    });
  return res.count === 1;
}

export async function listTeam(ctx: TeamCtx) {
  assertCan(ctx, "members:read");
  const [members, invitations] = await Promise.all([
    ctx.tdb.membership.findMany({
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: "asc" },
    }),
    ctx.tdb.invitation.findMany({
      where: { usedAt: null, revokedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  return { members, invitations };
}

/** Retirer un membre : impossible de se retirer soi-même ou de retirer le dernier dirigeant. */
export async function removeMember(
  ctx: TeamCtx,
  membershipId: string,
): Promise<{ ok: boolean; error?: string }> {
  assertCan(ctx, "members:manage");
  const m = await ctx.tdb.membership.findFirst({ where: { id: membershipId } });
  if (!m) return { ok: false, error: "Membre introuvable." };
  if (m.userId === ctx.user.id)
    return { ok: false, error: "Vous ne pouvez pas vous retirer vous-même." };
  if (
    m.role === "CLIENT_OWNER" &&
    (await ctx.tdb.membership.count({ where: { role: "CLIENT_OWNER" } })) <= 1
  )
    return { ok: false, error: "L'organisation doit garder au moins un dirigeant." };
  await ctx.tdb.membership.delete({ where: { id: m.id } });
  // Les sessions du membre retiré perdent l'organisation active.
  await db.session.updateMany({
    where: { userId: m.userId, activeOrgId: ctx.org.id },
    data: { activeOrgId: null },
  });
  await audit({
    action: "member.removed",
    organizationId: ctx.org.id,
    actorId: ctx.user.id,
    targetType: "User",
    targetId: m.userId,
  });
  return { ok: true };
}

/** Invitation valide (non utilisée, non révoquée, non expirée) correspondant au jeton. */
export async function findInvitation(token: string) {
  const tokenHash = verifySignedToken(token);
  if (!tokenHash) return null;
  const inv = await db.invitation.findUnique({
    where: { tokenHash },
    include: { organization: { select: { id: true, name: true } } },
  });
  if (!inv || inv.usedAt || inv.revokedAt || inv.expiresAt < new Date()) return null;
  return inv;
}

const newAccountSchema = z.object({
  name: z.string().trim().min(2, "Indiquez votre nom").max(120),
  password: passwordSchema,
});

export type AcceptResult =
  | { ok: true; userId: string; organizationId: string }
  | { ok: false; error: string; fields?: Record<string, string> };

/**
 * Accepter une invitation. Avec un compte connecté, l'adresse doit correspondre ; sinon un compte
 * est créé. L'usage unique est garanti par une mise à jour conditionnelle dans la transaction.
 */
export async function acceptInvitation(
  token: string,
  opts: { currentUser?: { id: string; email: string } | null; newAccount?: unknown },
  ipHash: string | null,
): Promise<AcceptResult> {
  const inv = await findInvitation(token);
  const invalid = {
    ok: false as const,
    error: "Cette invitation n'est plus valide. Demandez-en une nouvelle.",
  };
  if (!inv) return invalid;

  let account: { name: string; passwordHash: string } | null = null;
  if (opts.currentUser) {
    if (opts.currentUser.email !== inv.email)
      return {
        ok: false,
        error: `Cette invitation est destinée à ${inv.email}. Connectez-vous avec cette adresse.`,
      };
  } else {
    if (await db.user.findUnique({ where: { email: inv.email } }))
      return {
        ok: false,
        error:
          "Un compte existe déjà pour cette adresse : connectez-vous pour accepter l'invitation.",
      };
    const parsed = newAccountSchema.safeParse(opts.newAccount);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const i of parsed.error.issues) fields[String(i.path[0])] ??= i.message;
      return { ok: false, error: "Vérifiez les champs signalés.", fields };
    }
    account = { name: parsed.data.name, passwordHash: await hashPassword(parsed.data.password) };
  }

  return db.$transaction(async (tx) => {
    const used = await tx.invitation.updateMany({
      where: { id: inv.id, usedAt: null, revokedAt: null },
      data: { usedAt: new Date() },
    });
    if (used.count !== 1) return invalid;
    const userId = opts.currentUser
      ? opts.currentUser.id
      : (
          await tx.user.create({
            data: {
              email: inv.email,
              name: account!.name,
              passwordHash: account!.passwordHash,
              emailVerifiedAt: new Date(),
            },
          })
        ).id;
    await tx.membership.upsert({
      where: { userId_organizationId: { userId, organizationId: inv.organizationId } },
      update: {},
      create: { userId, organizationId: inv.organizationId, role: inv.role },
    });
    await audit(
      {
        action: "member.joined",
        organizationId: inv.organizationId,
        actorId: userId,
        targetType: "Invitation",
        targetId: inv.id,
        ipHash,
      },
      tx,
    );
    return { ok: true as const, userId, organizationId: inv.organizationId };
  });
}
