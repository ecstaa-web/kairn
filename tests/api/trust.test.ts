import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { ForbiddenError } from "@/server/auth/guard";
import {
  getPublicTrustCenter,
  getTrustSettings,
  rotateTrustSlug,
  saveTrustSettings,
  setTrustPublished,
  trustSlug,
} from "@/features/trust/service";
import { makeCtx, resetDb } from "../support/db";

let n = 0;
async function evidence(
  orgId: string,
  userId: string,
  over: Partial<{ title: string; scanStatus: "CLEAN" | "INFECTED"; validUntil: Date | null }> = {},
) {
  n += 1;
  return db.evidence.create({
    data: {
      organizationId: orgId,
      title: over.title ?? `Preuve ${n}`,
      fileName: `preuve-${n}.pdf`,
      storageKey: `k-${n}-${Date.now()}`,
      mimeType: "application/pdf",
      sizeBytes: 100,
      sha256: "0".repeat(64),
      scanStatus: over.scanStatus ?? "CLEAN",
      validUntil: over.validUntil ?? null,
      uploadedById: userId,
    },
  });
}

async function score(orgId: string, global: number, domains: Record<string, number | null>) {
  const ref = await db.referential.upsert({
    where: { key: "t" },
    update: {},
    create: { key: "t", title: "T" },
  });
  const v = await db.referentialVersion.upsert({
    where: { referentialId_version: { referentialId: ref.id, version: "1" } },
    update: {},
    create: { referentialId: ref.id, version: "1", content: {}, checksum: "x" },
  });
  const a = await db.assessment.create({
    data: { organizationId: orgId, referentialVersionId: v.id },
  });
  await db.scoreSnapshot.create({
    data: { organizationId: orgId, assessmentId: a.id, global, domains, reason: "t" },
  });
}

const base = {
  headline: "Nous protégeons les données de nos clients.",
  showScore: true,
  showDomains: false,
  indexable: false,
  evidenceIds: [] as string[],
  notes: [{ label: "Hébergement en France", description: "Données hébergées en France." }],
};

describe("Trust Center", () => {
  beforeEach(resetDb);

  it("adresse lisible et non devinable", () => {
    expect(trustSlug("Électricité Garnier & Fils", "ab12cd34")).toBe(
      "electricite-garnier-fils-ab12cd34",
    );
    expect(trustSlug("!!!", "00ff00ff")).toBe("entreprise-00ff00ff");
    expect(trustSlug("x")).toMatch(/^x-[0-9a-f]{8}$/);
  });

  it("réservé au dirigeant", async () => {
    const ctx = await makeCtx("CLIENT_CONTRIBUTOR");
    await expect(getTrustSettings(ctx)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(saveTrustSettings(ctx, base)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(setTrustPublished(ctx, true)).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("publie seulement ce qui est coché, jamais avant publication, et révoque", async () => {
    const ctx = await makeCtx("CLIENT_OWNER", "Mécanique Alpha");
    await score(ctx.org.id, 72, { cyber: 80, gdpr: 60, einvoicing: null, nis2: null });
    const ok = await evidence(ctx.org.id, ctx.user.id, { title: "Attestation MFA" });
    const infected = await evidence(ctx.org.id, ctx.user.id, { scanStatus: "INFECTED" });
    const expired = await evidence(ctx.org.id, ctx.user.id, {
      validUntil: new Date(Date.now() - 86_400_000),
    });
    const other = await makeCtx("CLIENT_OWNER", "Autre");
    const foreign = await evidence(other.org.id, other.user.id);

    const settings = await getTrustSettings(ctx);
    expect(settings.center).toBeNull();
    expect(settings.evidences.map((e) => e.id)).toEqual([ok.id]);

    for (const id of [infected.id, expired.id, foreign.id])
      expect(await saveTrustSettings(ctx, { ...base, evidenceIds: [id] })).toMatchObject({
        ok: false,
      });
    expect(await saveTrustSettings(ctx, { ...base, headline: "court" })).toMatchObject({
      ok: false,
    });
    expect(await saveTrustSettings(ctx, { ...base, evidenceIds: [ok.id] })).toEqual({ ok: true });

    const center = (await getTrustSettings(ctx)).center!;
    expect(center.slug).toMatch(/^mecanique-alpha-\d+-[0-9a-f]{8}$/);
    // Pas encore publié : rien n'est visible.
    expect(await getPublicTrustCenter(center.slug)).toBeNull();

    await setTrustPublished(ctx, true);
    const pub = await getPublicTrustCenter(center.slug);
    expect(pub).toMatchObject({
      name: ctx.org.name,
      score: { global: 72 },
      domains: [],
      evidences: [{ label: "Attestation MFA" }],
      notes: [{ label: "Hébergement en France" }],
      validated: null,
      indexable: false,
    });
    expect(JSON.stringify(pub)).not.toMatch(/storageKey|fileName|sha256|preuve-\d+\.pdf/);

    // Domaines affichés seulement sur demande, sans les domaines non évalués.
    await saveTrustSettings(ctx, {
      ...base,
      showDomains: true,
      showScore: false,
      evidenceIds: [ok.id],
    });
    const withDomains = (await getPublicTrustCenter(center.slug))!;
    expect(withDomains.score).toBeNull();
    expect(withDomains.domains.map((d) => d.key)).toEqual(["cyber", "gdpr"]);

    // Une preuve supprimée disparaît et ne revient jamais comme engagement.
    await db.evidence.delete({ where: { id: ok.id } });
    const afterDelete = (await getPublicTrustCenter(center.slug))!;
    expect(afterDelete.evidences).toEqual([]);
    expect(afterDelete.notes.map((x) => x.label)).toEqual(["Hébergement en France"]);

    // Nouvelle adresse : l'ancienne ne répond plus. Retrait : plus rien.
    const rotated = await rotateTrustSlug(ctx);
    expect(rotated.ok && rotated.slug).not.toBe(center.slug);
    expect(await getPublicTrustCenter(center.slug)).toBeNull();
    await setTrustPublished(ctx, false);
    expect(await getPublicTrustCenter((rotated as { slug: string }).slug)).toBeNull();

    const actions = (
      await db.auditLog.findMany({ where: { organizationId: ctx.org.id }, orderBy: { id: "asc" } })
    ).map((a) => a.action);
    expect(actions).toEqual([
      "trust.updated",
      "trust.published",
      "trust.updated",
      "trust.slug_rotated",
      "trust.unpublished",
    ]);
  });

  it("refuse une adresse malformée sans interroger la base", async () => {
    expect(await getPublicTrustCenter("../../etc")).toBeNull();
    expect(await getPublicTrustCenter("A".repeat(80))).toBeNull();
  });
});
