import "server-only";
import { createHash } from "node:crypto";
import { db } from "@/server/db";
import { getReferentialFiles } from "@/content/load";
import {
  BUNDLE_KEY,
  assertUniqueIds,
  bundleSchema,
  canonicalJson,
  type ReferentialBundle,
} from "./bundle";

/** Assemble le socle depuis les fichiers YAML. La version est la plus récente des versions de domaine. */
export function buildBundleFromFiles(): ReferentialBundle {
  const domains = getReferentialFiles();
  const version =
    domains
      .map((d) => d.version)
      .sort()
      .at(-1) ?? "0";
  const bundle = bundleSchema.parse({ key: BUNDLE_KEY, version, domains });
  assertUniqueIds(bundle);
  return bundle;
}

export function bundleChecksum(bundle: ReferentialBundle): string {
  return createHash("sha256").update(canonicalJson(bundle)).digest("hex");
}

/**
 * Publie le socle courant. Idempotent : si une version de même contenu existe, elle est renvoyée.
 * Si le libellé de version existe déjà avec un contenu différent, un suffixe est ajouté (2026.12-2…).
 */
export async function publishBundle(bundle: ReferentialBundle = buildBundleFromFiles()) {
  const checksum = bundleChecksum(bundle);
  const referential = await db.referential.upsert({
    where: { key: BUNDLE_KEY },
    update: {},
    create: { key: BUNDLE_KEY, title: "Socle Kairn" },
  });
  const same = await db.referentialVersion.findFirst({
    where: { referentialId: referential.id, checksum },
  });
  if (same) {
    return same.publishedAt
      ? same
      : db.referentialVersion.update({ where: { id: same.id }, data: { publishedAt: new Date() } });
  }
  const taken = await db.referentialVersion.count({
    where: { referentialId: referential.id, version: { startsWith: bundle.version } },
  });
  const version = taken === 0 ? bundle.version : `${bundle.version}-${taken + 1}`;
  return db.referentialVersion.create({
    data: {
      referentialId: referential.id,
      version,
      content: { ...bundle, version },
      checksum,
      publishedAt: new Date(),
    },
  });
}

/** Dernière version publiée ; publie le socle des fichiers s'il n'y en a encore aucune. */
export async function latestPublishedVersion() {
  const latest = await db.referentialVersion.findFirst({
    where: { referential: { key: BUNDLE_KEY }, publishedAt: { not: null } },
    orderBy: { publishedAt: "desc" },
  });
  return latest ?? publishBundle();
}

const parsed = new Map<string, ReferentialBundle>();
/** Contenu validé d'une version (mis en cache : une version publiée est immuable). */
export async function getBundle(versionId: string): Promise<ReferentialBundle> {
  const hit = parsed.get(versionId);
  if (hit) return hit;
  const v = await db.referentialVersion.findUniqueOrThrow({ where: { id: versionId } });
  const bundle = bundleSchema.parse(v.content);
  parsed.set(versionId, bundle);
  return bundle;
}
