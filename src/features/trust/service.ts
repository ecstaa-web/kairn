import "server-only";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { db } from "@/server/db";
import { audit } from "@/server/audit-log";
import { assertCan } from "@/server/auth/guard";
import { getScoringFile } from "@/content/load";
import { levelFor } from "@/features/cockpit/data";
import type { Ctx } from "@/server/auth/context";

type TrustCtx = Pick<Ctx, "tdb" | "role" | "user" | "org">;

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_EVIDENCE = 20;
const MAX_NOTES = 10;

/** Adresse publique : nom lisible + suffixe aléatoire (impossible à deviner d'une organisation à l'autre). */
export function trustSlug(name: string, suffix = randomBytes(4).toString("hex")): string {
  const base = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
  return `${base || "entreprise"}-${suffix}`;
}

/** Une preuve n'est montrable que saine, non supprimée et en cours de validité. */
function showable(
  e: { scanStatus: string; deletedAt: Date | null; validUntil: Date | null },
  now: Date,
) {
  return e.scanStatus === "CLEAN" && !e.deletedAt && (!e.validUntil || e.validUntil > now);
}

export const trustSettingsSchema = z.object({
  headline: z
    .string()
    .trim()
    .min(10, "Phrase d'accroche trop courte (10 caractères).")
    .max(160, "Phrase d'accroche trop longue (160 caractères)."),
  showScore: z.boolean(),
  showDomains: z.boolean(),
  indexable: z.boolean(),
  evidenceIds: z
    .array(z.string().min(1).max(40))
    .max(MAX_EVIDENCE, `${MAX_EVIDENCE} preuves au plus.`),
  notes: z
    .array(
      z.object({
        label: z.string().trim().min(2, "Engagement sans titre.").max(80, "Titre trop long (80)."),
        description: z.string().trim().max(240, "Description trop longue (240).").default(""),
      }),
    )
    .max(MAX_NOTES, `${MAX_NOTES} engagements au plus.`),
});
export type TrustSettingsInput = z.input<typeof trustSettingsSchema>;

/** Réglages côté dirigeant : état actuel et preuves éligibles. */
export async function getTrustSettings(ctx: TrustCtx, now = new Date()) {
  assertCan(ctx, "trust:manage");
  const [center, evidences] = await Promise.all([
    ctx.tdb.trustCenter.findFirst({ include: { items: { orderBy: { position: "asc" } } } }),
    ctx.tdb.evidence.findMany({
      where: { deletedAt: null, scanStatus: "CLEAN" },
      orderBy: { createdAt: "desc" },
      select: { id: true, title: true, validUntil: true, scanStatus: true, deletedAt: true },
    }),
  ]);
  return {
    center: center
      ? {
          slug: center.slug,
          published: center.published,
          publishedAt: center.publishedAt,
          headline: center.headline,
          showScore: center.showScore,
          showDomains: center.showDomains,
          indexable: center.indexable,
          evidenceIds: center.items.filter((i) => i.evidenceId).map((i) => i.evidenceId!),
          notes: center.items
            .filter((i) => !i.evidenceId && i.description !== null)
            .map((i) => ({ label: i.label, description: i.description ?? "" })),
          updatedAt: center.updatedAt,
        }
      : null,
    evidences: evidences
      .filter((e) => showable(e, now))
      .map((e) => ({ id: e.id, title: e.title, validUntil: e.validUntil })),
  };
}

export async function saveTrustSettings(ctx: TrustCtx, raw: unknown, now = new Date()) {
  assertCan(ctx, "trust:manage");
  const parsed = trustSettingsSchema.safeParse(raw);
  if (!parsed.success) return { ok: false as const, error: parsed.error.issues[0]!.message };
  const input = parsed.data;
  const ids = [...new Set(input.evidenceIds)];
  // Uniquement des preuves de l'organisation (client restreint), saines et valides.
  const evidences = ids.length
    ? await ctx.tdb.evidence.findMany({
        where: { id: { in: ids } },
        select: { id: true, title: true, scanStatus: true, deletedAt: true, validUntil: true },
      })
    : [];
  const usable = evidences.filter((e) => showable(e, now));
  if (usable.length !== ids.length)
    return { ok: false as const, error: "Une preuve choisie n'est plus disponible ou a expiré." };
  const byId = new Map(usable.map((e) => [e.id, e]));

  const existing = await ctx.tdb.trustCenter.findFirst({ select: { id: true } });
  await db.$transaction(async (tx) => {
    const data = {
      headline: input.headline,
      showScore: input.showScore,
      showDomains: input.showDomains,
      indexable: input.indexable,
    };
    const center = existing
      ? await tx.trustCenter.update({ where: { id: existing.id }, data })
      : await tx.trustCenter.create({
          data: { ...data, organizationId: ctx.org.id, slug: trustSlug(ctx.org.name) },
        });
    await tx.trustItem.deleteMany({ where: { trustCenterId: center.id } });
    await tx.trustItem.createMany({
      data: [
        ...ids.map((id, i) => ({
          trustCenterId: center.id,
          evidenceId: id,
          label: byId.get(id)!.title,
          position: i,
        })),
        ...input.notes.map((n, i) => ({
          trustCenterId: center.id,
          label: n.label,
          // Chaîne (même vide) = engagement ; null = preuve. Une preuve supprimée (evidenceId remis à
          // null) ne peut donc jamais réapparaître comme engagement avec son titre.
          description: n.description,
          position: ids.length + i,
        })),
      ],
    });
    await audit(
      {
        action: "trust.updated",
        organizationId: ctx.org.id,
        actorId: ctx.user.id,
        targetType: "TrustCenter",
        targetId: center.id,
        metadata: { evidences: ids.length, notes: input.notes.length, ...data },
      },
      tx,
    );
  });
  return { ok: true as const };
}

/** Publication et retrait : effet immédiat sur l'adresse publique. */
export async function setTrustPublished(ctx: TrustCtx, published: boolean) {
  assertCan(ctx, "trust:manage");
  const center = await ctx.tdb.trustCenter.findFirst({ select: { id: true } });
  if (!center) return { ok: false as const, error: "Enregistrez d'abord vos réglages." };
  await ctx.tdb.trustCenter.update({
    where: { id: center.id },
    data: { published, publishedAt: published ? new Date() : null },
  });
  await audit({
    action: published ? "trust.published" : "trust.unpublished",
    organizationId: ctx.org.id,
    actorId: ctx.user.id,
    targetType: "TrustCenter",
    targetId: center.id,
  });
  return { ok: true as const };
}

/** Nouvelle adresse : l'ancienne cesse aussitôt de fonctionner (lien diffusé trop largement). */
export async function rotateTrustSlug(ctx: TrustCtx) {
  assertCan(ctx, "trust:manage");
  const center = await ctx.tdb.trustCenter.findFirst({ select: { id: true } });
  if (!center) return { ok: false as const, error: "Enregistrez d'abord vos réglages." };
  const slug = trustSlug(ctx.org.name);
  await ctx.tdb.trustCenter.update({ where: { id: center.id }, data: { slug } });
  await audit({
    action: "trust.slug_rotated",
    organizationId: ctx.org.id,
    actorId: ctx.user.id,
    targetType: "TrustCenter",
    targetId: center.id,
  });
  return { ok: true as const, slug };
}

/**
 * Page publique. Ne renvoie rien si l'adresse est inconnue ou retirée. Seul ce que le dirigeant a
 * coché est exposé ; les fichiers de preuve ne sont jamais téléchargeables publiquement.
 */
export async function getPublicTrustCenter(rawSlug: string, now = new Date()) {
  if (rawSlug.length > 60 || !SLUG_RE.test(rawSlug)) return null;
  const center = await db.trustCenter.findUnique({
    where: { slug: rawSlug },
    include: {
      organization: { select: { id: true, name: true, sector: true, headcount: true } },
      items: {
        orderBy: { position: "asc" },
        include: {
          evidence: {
            select: {
              title: true,
              validUntil: true,
              scanStatus: true,
              deletedAt: true,
              createdAt: true,
            },
          },
        },
      },
    },
  });
  if (!center?.published) return null;
  const orgId = center.organization.id;
  const [snapshot, assessment] = await Promise.all([
    db.scoreSnapshot.findFirst({
      where: { organizationId: orgId },
      orderBy: { createdAt: "desc" },
      select: { global: true, domains: true, createdAt: true },
    }),
    db.assessment.findFirst({
      where: { organizationId: orgId },
      orderBy: { startedAt: "desc" },
      select: { status: true, validatedAt: true },
    }),
  ]);
  const scoring = getScoringFile();
  const domains = (snapshot?.domains ?? {}) as Record<string, number | null>;
  const global = snapshot?.global ?? null;
  return {
    name: center.organization.name,
    sector: center.organization.sector,
    headline: center.headline,
    indexable: center.indexable,
    updatedAt:
      snapshot && snapshot.createdAt > center.updatedAt ? snapshot.createdAt : center.updatedAt,
    validated: assessment?.status === "VALIDATED" ? (assessment.validatedAt ?? null) : null,
    score:
      center.showScore && global !== null
        ? { global, level: levelFor(global).current?.label ?? null }
        : null,
    domains: center.showDomains
      ? Object.entries(scoring.domains)
          .map(([key, d]) => ({ key, label: d.label, score: domains[key] ?? null }))
          .filter((d) => d.score !== null)
      : [],
    evidences: center.items
      .filter((i) => i.evidence && showable(i.evidence, now))
      .map((i) => ({
        label: i.label,
        validUntil: i.evidence!.validUntil,
        since: i.evidence!.createdAt,
      })),
    notes: center.items
      .filter((i) => !i.evidenceId && i.description !== null)
      .map((i) => ({ label: i.label, description: i.description || null })),
  };
}
