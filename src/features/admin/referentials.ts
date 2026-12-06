import "server-only";
import { z } from "zod";
import { db } from "@/server/db";
import { audit } from "@/server/audit-log";
import { assertPlatform } from "@/server/auth/platform";
import { bundleChecksum } from "@/features/audit/referential";
import {
  BUNDLE_KEY,
  assertUniqueIds,
  bundleQuestions,
  bundleSchema,
  type ReferentialBundle,
} from "@/features/audit/bundle";
import type { Role } from "@/generated/prisma/enums";

type AdminCtx = { user: { id: string }; role: Role | null };

const guard = (ctx: AdminCtx) => assertPlatform(ctx, "admin:referentials");

/** Limite d'un import (JSON) : largement au-dessus d'un socle réel (~150 Ko). */
export const MAX_IMPORT_BYTES = 2_000_000;

export type BundleDiff = {
  added: string[];
  removed: string[];
  changed: string[];
  domains: { domain: string; before: number; after: number }[];
};

/** Différences entre deux socles, question par question (identifiant stable). */
export function diffBundles(
  before: ReferentialBundle | null,
  after: ReferentialBundle,
): BundleDiff {
  const a = new Map((before ? bundleQuestions(before) : []).map((q) => [q.id, q]));
  const b = new Map(bundleQuestions(after).map((q) => [q.id, q]));
  const added = [...b.keys()].filter((id) => !a.has(id));
  const removed = [...a.keys()].filter((id) => !b.has(id));
  const changed = [...b.keys()].filter(
    (id) => a.has(id) && JSON.stringify(a.get(id)) !== JSON.stringify(b.get(id)),
  );
  const domainKeys = [
    ...new Set([...(before?.domains ?? []), ...after.domains].map((d) => d.domain)),
  ];
  const count = (bundle: ReferentialBundle | null, domain: string) =>
    bundle?.domains.find((d) => d.domain === domain)?.questions.length ?? 0;
  return {
    added,
    removed,
    changed,
    domains: domainKeys.map((domain) => ({
      domain,
      before: count(before, domain),
      after: count(after, domain),
    })),
  };
}

/** Lecture et validation d'un socle importé ; messages lisibles, jamais de pile technique. */
export function parseBundle(
  text: string,
): { ok: true; bundle: ReferentialBundle } | { ok: false; error: string } {
  if (text.length > MAX_IMPORT_BYTES)
    return { ok: false, error: "Fichier trop volumineux (2 Mo au plus)." };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: "Le fichier n'est pas un JSON valide." };
  }
  const parsed = bundleSchema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return {
      ok: false,
      error: `Structure invalide${first ? ` (${first.path.join(".") || "racine"} : ${first.message})` : ""}.`,
    };
  }
  try {
    assertUniqueIds(parsed.data);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Identifiants en double." };
  }
  return { ok: true, bundle: parsed.data };
}

async function referential() {
  return db.referential.upsert({
    where: { key: BUNDLE_KEY },
    update: {},
    create: { key: BUNDLE_KEY, title: "Socle Kairn" },
  });
}

/** Versions du socle, de la plus récente à la plus ancienne, avec leur usage. */
export async function listReferentialVersions(ctx: AdminCtx) {
  guard(ctx);
  const versions = await db.referentialVersion.findMany({
    where: { referential: { key: BUNDLE_KEY } },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { assessments: true } } },
  });
  const current = versions
    .filter((v) => v.publishedAt)
    .sort((x, y) => y.publishedAt!.getTime() - x.publishedAt!.getTime())[0];
  const currentBundle = current ? bundleSchema.parse(current.content) : null;
  return versions.map((v) => {
    const bundle = bundleSchema.parse(v.content);
    return {
      id: v.id,
      version: v.version,
      checksum: v.checksum.slice(0, 12),
      createdAt: v.createdAt,
      publishedAt: v.publishedAt,
      current: v.id === current?.id,
      assessments: v._count.assessments,
      questions: bundleQuestions(bundle).length,
      diff: !v.publishedAt ? diffBundles(currentBundle, bundle) : null,
    };
  });
}

/** Export d'une version (JSON canonique, réimportable tel quel). */
export async function exportReferentialVersion(ctx: AdminCtx, id: string) {
  guard(ctx);
  const v = await db.referentialVersion.findFirst({
    where: { id, referential: { key: BUNDLE_KEY } },
  });
  if (!v) return null;
  await audit({
    action: "referential.exported",
    actorId: ctx.user.id,
    targetType: "ReferentialVersion",
    targetId: v.id,
    metadata: { version: v.version },
  });
  return { fileName: `kairn-socle-${v.version}.json`, json: JSON.stringify(v.content, null, 2) };
}

/**
 * Import en brouillon : rien ne change pour les audits tant que la version n'est pas publiée.
 * Un contenu identique à une version existante n'est pas dupliqué.
 */
export async function importReferentialDraft(ctx: AdminCtx, text: string) {
  guard(ctx);
  const parsed = parseBundle(text);
  if (!parsed.ok) return parsed;
  const bundle = parsed.bundle;
  const ref = await referential();
  const checksum = bundleChecksum(bundle);
  const same = await db.referentialVersion.findFirst({
    where: { referentialId: ref.id, checksum },
  });
  if (same) return { ok: true as const, id: same.id, version: same.version, duplicate: true };
  const taken = await db.referentialVersion.count({
    where: { referentialId: ref.id, version: { startsWith: bundle.version } },
  });
  const version = taken === 0 ? bundle.version : `${bundle.version}-${taken + 1}`;
  const created = await db.referentialVersion.create({
    data: { referentialId: ref.id, version, content: { ...bundle, version }, checksum },
  });
  await audit({
    action: "referential.imported",
    actorId: ctx.user.id,
    targetType: "ReferentialVersion",
    targetId: created.id,
    metadata: { version, questions: bundleQuestions(bundle).length },
  });
  return { ok: true as const, id: created.id, version, duplicate: false };
}

const idSchema = z.string().min(1).max(40);

/** Publication : les nouveaux audits utiliseront cette version ; les audits existants restent figés. */
export async function publishReferentialVersion(ctx: AdminCtx, rawId: string) {
  guard(ctx);
  const id = idSchema.safeParse(rawId);
  if (!id.success) return { ok: false as const, error: "Version introuvable." };
  const v = await db.referentialVersion.findFirst({
    where: { id: id.data, referential: { key: BUNDLE_KEY } },
  });
  if (!v) return { ok: false as const, error: "Version introuvable." };
  if (v.publishedAt) return { ok: false as const, error: "Cette version est déjà publiée." };
  await db.referentialVersion.update({ where: { id: v.id }, data: { publishedAt: new Date() } });
  await audit({
    action: "referential.published",
    actorId: ctx.user.id,
    targetType: "ReferentialVersion",
    targetId: v.id,
    metadata: { version: v.version },
  });
  return { ok: true as const };
}
