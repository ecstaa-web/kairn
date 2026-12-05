import "server-only";
import { z } from "zod";
import { db } from "@/server/db";
import { audit } from "@/server/audit-log";
import { assertCan } from "@/server/auth/guard";
import type { Ctx } from "@/server/auth/context";
import { signedToken, verifySignedToken } from "@/server/security/crypto";
import { reportDataSchema } from "./data";

type ShareCtx = Pick<Ctx, "tdb" | "role" | "user" | "org">;

const createSchema = z.object({
  reportId: z.string().min(1).max(40),
  days: z.coerce.number().int().min(1).max(90).default(14),
});

/** Lien de partage d'un rapport : jeton signé HMAC stocké haché, expirable et révocable. */
export async function createShareLink(ctx: ShareCtx, raw: unknown) {
  assertCan(ctx, "reports:share");
  const input = createSchema.parse(raw);
  const report = await ctx.tdb.report.findFirst({ where: { id: input.reportId } });
  if (!report) return { ok: false as const, error: "Rapport introuvable." };
  const { token, tokenHash } = signedToken();
  const link = await ctx.tdb.shareLink.create({
    data: {
      organizationId: ctx.org.id,
      kind: "REPORT",
      targetId: report.id,
      tokenHash,
      expiresAt: new Date(Date.now() + input.days * 86_400_000),
      createdById: ctx.user.id,
    },
  });
  await audit({
    action: "report.shared",
    organizationId: ctx.org.id,
    actorId: ctx.user.id,
    targetType: "ShareLink",
    targetId: link.id,
    metadata: { days: input.days },
  });
  return { ok: true as const, id: link.id, token, expiresAt: link.expiresAt };
}

export async function revokeShareLink(ctx: ShareCtx, id: string) {
  assertCan(ctx, "reports:share");
  const res = await ctx.tdb.shareLink.updateMany({
    where: { id, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  if (res.count)
    await audit({
      action: "report.share_revoked",
      organizationId: ctx.org.id,
      actorId: ctx.user.id,
      targetType: "ShareLink",
      targetId: id,
    });
  return res.count === 1;
}

export async function listShareLinks(ctx: ShareCtx) {
  assertCan(ctx, "reports:read");
  return ctx.tdb.shareLink.findMany({
    where: { revokedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
}

/** Résolution publique d'un lien (sans session) : signature, expiration, révocation, compteur de vues. */
export async function resolveSharedReport(token: string, { countView = true } = {}) {
  const tokenHash = verifySignedToken(token);
  if (!tokenHash) return null;
  const link = await db.shareLink.findUnique({ where: { tokenHash } });
  if (!link || link.revokedAt || link.expiresAt < new Date() || link.kind !== "REPORT") return null;
  const report = await db.report.findFirst({
    where: { id: link.targetId, organizationId: link.organizationId },
  });
  if (!report) return null;
  if (countView)
    await db.shareLink.update({ where: { id: link.id }, data: { viewCount: { increment: 1 } } });
  return {
    data: reportDataSchema.parse(report.data),
    expiresAt: link.expiresAt,
    kind: report.kind,
  };
}
