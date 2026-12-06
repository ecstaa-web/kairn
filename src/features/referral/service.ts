import "server-only";
import { db } from "@/server/db";
import { audit } from "@/server/audit-log";
import { hmac, safeEqual } from "@/server/security/crypto";
import { rateLimit } from "@/server/security/rate-limit";
import { assertCan } from "@/server/auth/guard";
import { assertPlatform } from "@/server/auth/platform";
import { toCsv } from "@/lib/csv";
import type { Ctx } from "@/server/auth/context";
import type { Role } from "@/generated/prisma/enums";

/** Cookie d'attribution posé au clic sur un lien prescripteur (90 jours, signé). */
export const REFERRAL_COOKIE = "kairn_ref";
export const REFERRAL_COOKIE_MAX_AGE = 90 * 86_400;
export const SHARING_SCOPE = "score";
const CODE_RE = /^[A-Z0-9]{4,16}$/;

export function normalizeCode(raw: string): string | null {
  const code = raw.trim().toUpperCase();
  return CODE_RE.test(code) ? code : null;
}

/** Valeur du cookie : « identifiant.signature » ; la signature empêche d'attribuer à un autre prescripteur. */
export function signReferral(referralId: string): string {
  return `${referralId}.${hmac(`ref:${referralId}`)}`;
}

export function verifyReferralCookie(value: string | undefined | null): string | null {
  if (!value) return null;
  const [id, sig] = value.split(".");
  if (!id || !sig || !safeEqual(hmac(`ref:${id}`), sig)) return null;
  return id;
}

/**
 * Clic sur un lien prescripteur : une trace par visiteur (cookie existant réutilisé),
 * limitée par IP pour qu'un robot ne gonfle pas les statistiques.
 */
export async function recordClick(
  rawCode: string,
  ipHash: string | null,
  existingCookie: string | undefined,
): Promise<{ code: string; cookie: string | null } | null> {
  const code = normalizeCode(rawCode);
  if (!code) return null;
  const prescriber = await db.prescriber.findUnique({ where: { code }, select: { id: true } });
  if (!prescriber) return null;

  const previous = verifyReferralCookie(existingCookie);
  if (previous) {
    const ref = await db.referral.findUnique({ where: { id: previous } });
    if (ref?.prescriberId === prescriber.id) return { code, cookie: null };
  }
  const rl = await rateLimit(`refclick:${ipHash ?? "unknown"}`, 30, 60 * 60_000);
  if (!rl.allowed) return { code, cookie: null };
  const referral = await db.referral.create({
    data: { prescriberId: prescriber.id, status: "CLICKED" },
  });
  return { code, cookie: signReferral(referral.id) };
}

/**
 * Attribution à l'inscription (dans la transaction de création) : réutilise la trace du clic
 * si elle appartient bien au prescripteur indiqué et n'est rattachée à aucune organisation.
 */
export async function attachReferral(
  tx: Pick<typeof db, "referral" | "prescriber">,
  input: { code?: string; clickReferralId?: string | null; email: string },
): Promise<{ id: string; code: string } | null> {
  const code = input.code ? normalizeCode(input.code) : null;
  let prescriber = code
    ? await tx.prescriber.findUnique({ where: { code }, select: { id: true, code: true } })
    : null;
  const click = input.clickReferralId
    ? await tx.referral.findUnique({
        where: { id: input.clickReferralId },
        include: { organization: { select: { id: true } }, prescriber: { select: { code: true } } },
      })
    : null;
  const usableClick =
    click && !click.organization && (!prescriber || click.prescriberId === prescriber.id)
      ? click
      : null;
  if (!prescriber && usableClick)
    prescriber = { id: usableClick.prescriberId, code: usableClick.prescriber.code };
  if (!prescriber) return null;
  const referral = usableClick
    ? await tx.referral.update({
        where: { id: usableClick.id },
        data: { status: "SIGNED_UP", leadEmail: input.email },
      })
    : await tx.referral.create({
        data: { prescriberId: prescriber.id, status: "SIGNED_UP", leadEmail: input.email },
      });
  return { id: referral.id, code: prescriber.code };
}

type PartnerCtx = { user: { id: string }; role: Role | null };

async function prescriberOf(ctx: PartnerCtx) {
  assertPlatform(ctx, "referral:read");
  const prescriber = await db.prescriber.findUnique({ where: { userId: ctx.user.id } });
  return prescriber;
}

/**
 * Tableau de bord prescripteur. Ne contient jamais de donnée de conformité, sauf le score
 * global et par domaine d'un client qui y a explicitement consenti (consentement non révoqué).
 */
export async function getPartnerDashboard(ctx: PartnerCtx) {
  const prescriber = await prescriberOf(ctx);
  if (!prescriber) return null;
  const referrals = await db.referral.findMany({
    where: { prescriberId: prescriber.id },
    orderBy: { createdAt: "desc" },
    include: {
      organization: {
        select: {
          id: true,
          name: true,
          sector: true,
          subscription: { select: { status: true, planKey: true } },
          sharingConsents: {
            where: { prescriberId: prescriber.id, revokedAt: null, scope: SHARING_SCOPE },
            select: { grantedAt: true },
            take: 1,
          },
        },
      },
    },
  });
  const sharedOrgIds = referrals
    .filter((r) => r.organization && r.organization.sharingConsents.length > 0)
    .map((r) => r.organization!.id);
  const scores = sharedOrgIds.length
    ? await db.scoreSnapshot.findMany({
        where: { organizationId: { in: sharedOrgIds } },
        orderBy: { createdAt: "desc" },
        distinct: ["organizationId"],
        select: { organizationId: true, global: true, domains: true, createdAt: true },
      })
    : [];
  const scoreByOrg = new Map(scores.map((s) => [s.organizationId, s]));
  const commissions = await db.commission.findMany({
    where: { prescriberId: prescriber.id },
    orderBy: { period: "desc" },
    include: { referral: { select: { organization: { select: { name: true } } } } },
  });
  const clients = referrals
    .filter((r) => r.organization)
    .map((r) => {
      const org = r.organization!;
      const shared = org.sharingConsents[0];
      const score = shared ? scoreByOrg.get(org.id) : undefined;
      return {
        referralId: r.id,
        name: org.name,
        sector: org.sector,
        status: r.status,
        since: r.createdAt,
        subscription: org.subscription?.status ?? null,
        sharedSince: shared?.grantedAt ?? null,
        score: score ? { global: score.global, domains: score.domains, at: score.createdAt } : null,
      };
    });
  const thisMonth = new Date().toISOString().slice(0, 7);
  return {
    prescriber: {
      firmName: prescriber.firmName,
      code: prescriber.code,
      commissionRate: prescriber.commissionRate,
    },
    stats: {
      clicks: referrals.length,
      signups: referrals.filter((r) => r.status !== "CLICKED").length,
      converted: referrals.filter((r) => r.status === "CONVERTED").length,
      monthCents: commissions
        .filter((c) => c.period === thisMonth)
        .reduce((s, c) => s + c.amountCents, 0),
      totalCents: commissions.reduce((s, c) => s + c.amountCents, 0),
    },
    clients,
    commissions: commissions.map((c) => ({
      id: c.id,
      period: c.period,
      client: c.referral.organization?.name ?? "Client résilié",
      baseCents: c.baseCents,
      amountCents: c.amountCents,
      status: c.status,
    })),
  };
}

const euros = (cents: number) => (cents / 100).toFixed(2).replace(".", ",");

/** Export comptable des commissions (toutes périodes ou un mois « AAAA-MM »). */
export async function commissionsCsv(ctx: PartnerCtx, period?: string): Promise<string> {
  const prescriber = await prescriberOf(ctx);
  if (!prescriber) return toCsv(["Période"], []);
  const valid = period && /^\d{4}-\d{2}$/.test(period) ? period : undefined;
  const rows = await db.commission.findMany({
    where: { prescriberId: prescriber.id, ...(valid ? { period: valid } : {}) },
    orderBy: [{ period: "asc" }, { createdAt: "asc" }],
    include: { referral: { select: { organization: { select: { name: true } } } } },
  });
  await audit({
    action: "referral.commissions_exported",
    actorId: ctx.user.id,
    metadata: { period: valid ?? "all", rows: rows.length },
  });
  return toCsv(
    ["Période", "Client", "Base HT (€)", "Taux", "Commission (€)", "Statut"],
    rows.map((c) => [
      c.period,
      c.referral.organization?.name ?? "Client résilié",
      euros(c.baseCents),
      `${Math.round(prescriber.commissionRate * 100)} %`,
      euros(c.amountCents),
      c.status === "PAID" ? "Versée" : "À verser",
    ]),
  );
}

type SharingCtx = Pick<Ctx, "tdb" | "role" | "user" | "org">;

/** Prescripteur de l'organisation et état du consentement de partage, côté client. */
export async function getSharing(ctx: SharingCtx) {
  assertCan(ctx, "org:read");
  if (!ctx.org.referralId) return null;
  const referral = await db.referral.findUnique({
    where: { id: ctx.org.referralId },
    select: { prescriber: { select: { id: true, firmName: true } } },
  });
  if (!referral) return null;
  const consent = await ctx.tdb.sharingConsent.findFirst({
    where: { prescriberId: referral.prescriber.id, scope: SHARING_SCOPE, revokedAt: null },
  });
  return { firmName: referral.prescriber.firmName, grantedAt: consent?.grantedAt ?? null };
}

/** Le dirigeant autorise ou retire le partage du score ; chaque changement est tracé. */
export async function setSharing(ctx: SharingCtx, granted: boolean, ipHash: string | null) {
  assertCan(ctx, "sharing:manage");
  if (!ctx.org.referralId) return { ok: false as const, error: "Aucun prescripteur associé." };
  const referral = await db.referral.findUnique({
    where: { id: ctx.org.referralId },
    select: { prescriberId: true },
  });
  if (!referral) return { ok: false as const, error: "Aucun prescripteur associé." };
  await db.$transaction(async (tx) => {
    if (granted) {
      const active = await tx.sharingConsent.findFirst({
        where: {
          organizationId: ctx.org.id,
          prescriberId: referral.prescriberId,
          scope: SHARING_SCOPE,
          revokedAt: null,
        },
      });
      if (!active)
        await tx.sharingConsent.create({
          data: {
            organizationId: ctx.org.id,
            prescriberId: referral.prescriberId,
            scope: SHARING_SCOPE,
            grantedById: ctx.user.id,
          },
        });
    } else {
      await tx.sharingConsent.updateMany({
        where: { organizationId: ctx.org.id, prescriberId: referral.prescriberId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    await tx.consent.create({
      data: {
        organizationId: ctx.org.id,
        userId: ctx.user.id,
        email: ctx.user.email,
        purpose: "partage-prescripteur-score",
        version: "1",
        granted,
        source: "app",
        ipHash,
      },
    });
    await audit(
      {
        action: granted ? "sharing.granted" : "sharing.revoked",
        organizationId: ctx.org.id,
        actorId: ctx.user.id,
        targetType: "Prescriber",
        targetId: referral.prescriberId,
        ipHash,
        metadata: { scope: SHARING_SCOPE },
      },
      tx,
    );
  });
  return { ok: true as const };
}
