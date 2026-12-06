import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { ForbiddenError } from "@/server/auth/guard";
import { buildBundleFromFiles, latestPublishedVersion } from "@/features/audit/referential";
import {
  diffBundles,
  exportReferentialVersion,
  importReferentialDraft,
  listReferentialVersions,
  parseBundle,
  publishReferentialVersion,
} from "@/features/admin/referentials";
import {
  listTemplates,
  resetTemplate,
  saveTemplate,
  unknownVariables,
} from "@/features/admin/templates";
import { listUsers, revokeSessions, unlockUser } from "@/features/admin/users";
import { checkAuditChain, listAuditLog } from "@/features/admin/journal";
import { loadTemplate } from "@/features/crm/service";
import { makeUser, resetDb } from "../support/db";

async function admin() {
  return { user: await makeUser(), role: "SUPER_ADMIN" as const };
}

describe("administration : droits", () => {
  beforeEach(resetDb);

  it("tout est refusé hors super-administrateur", async () => {
    const user = await makeUser();
    for (const role of ["CONSULTANT", "PRESCRIBER", "CLIENT_OWNER", null] as const) {
      const ctx = { user, role };
      await expect(listReferentialVersions(ctx)).rejects.toBeInstanceOf(ForbiddenError);
      await expect(importReferentialDraft(ctx, "{}")).rejects.toBeInstanceOf(ForbiddenError);
      await expect(listTemplates(ctx)).rejects.toBeInstanceOf(ForbiddenError);
      await expect(saveTemplate(ctx, "sequence.1", {})).rejects.toBeInstanceOf(ForbiddenError);
      await expect(listUsers(ctx)).rejects.toBeInstanceOf(ForbiddenError);
      await expect(unlockUser(ctx, user.id)).rejects.toBeInstanceOf(ForbiddenError);
      await expect(listAuditLog(ctx, {})).rejects.toBeInstanceOf(ForbiddenError);
      await expect(checkAuditChain(ctx)).rejects.toBeInstanceOf(ForbiddenError);
    }
  });
});

describe("administration : référentiels", () => {
  beforeEach(resetDb);

  it("valide un import et explique l'erreur", () => {
    expect(parseBundle("pas du json")).toEqual({
      ok: false,
      error: "Le fichier n'est pas un JSON valide.",
    });
    expect(parseBundle(JSON.stringify({ key: "kairn", version: "1", domains: [] }))).toMatchObject({
      ok: false,
      error: expect.stringContaining("Structure invalide"),
    });
    const bundle = buildBundleFromFiles();
    const dup = structuredClone(bundle);
    dup.domains[0]!.questions.push(dup.domains[0]!.questions[0]!);
    expect(parseBundle(JSON.stringify(dup)).ok).toBe(false);
    expect(parseBundle(JSON.stringify(bundle)).ok).toBe(true);
  });

  it("importe en brouillon, montre les différences, publie sans toucher aux audits existants", async () => {
    const ctx = await admin();
    const v1 = await latestPublishedVersion();
    const bundle = buildBundleFromFiles();
    const next = structuredClone(bundle);
    next.version = "2099.01";
    const removed = next.domains[0]!.questions.pop()!;
    next.domains[0]!.questions[0]!.text = "Intitulé reformulé";

    const res = await importReferentialDraft(ctx, JSON.stringify(next));
    expect(res).toMatchObject({ ok: true, version: "2099.01", duplicate: false });
    if (!res.ok) return;
    // Rejouer le même import ne crée rien.
    expect(await importReferentialDraft(ctx, JSON.stringify(next))).toMatchObject({
      ok: true,
      id: res.id,
      duplicate: true,
    });

    const versions = await listReferentialVersions(ctx);
    const draft = versions.find((v) => v.id === res.id)!;
    expect(draft.publishedAt).toBeNull();
    expect(draft.diff).toMatchObject({ removed: [removed.id], added: [] });
    expect(draft.diff!.changed).toContain(next.domains[0]!.questions[0]!.id);
    // Tant que le brouillon n'est pas publié, la version courante ne change pas.
    expect((await latestPublishedVersion()).id).toBe(v1.id);

    expect(await publishReferentialVersion(ctx, res.id)).toEqual({ ok: true });
    expect(await publishReferentialVersion(ctx, res.id)).toMatchObject({ ok: false });
    expect((await latestPublishedVersion()).id).toBe(res.id);
    const exported = await exportReferentialVersion(ctx, res.id);
    expect(exported?.fileName).toBe("kairn-socle-2099.01.json");
    expect(parseBundle(exported!.json).ok).toBe(true);
    const actions = (
      await db.auditLog.findMany({
        where: { actorId: ctx.user.id },
        orderBy: { id: "asc" },
        select: { action: true },
      })
    ).map((a) => a.action);
    expect(actions).toEqual([
      "referential.imported",
      "referential.published",
      "referential.exported",
    ]);
  });

  it("calcule un diff sans version de départ", () => {
    const d = diffBundles(null, buildBundleFromFiles());
    expect(d.removed).toEqual([]);
    expect(d.added.length).toBeGreaterThan(50);
  });
});

describe("administration : modèles d'emails", () => {
  beforeEach(resetDb);

  it("refuse une variable inconnue, enregistre, sert le CRM, puis rétablit", async () => {
    const ctx = await admin();
    expect(unknownVariables("Bonjour {{prenom}} de {{ville}}")).toEqual(["ville"]);
    expect(
      await saveTemplate(ctx, "sequence.1", {
        subject: "Pour {{entreprise}}",
        body: "Bonjour {{prenom}}, à {{ville}} il fait beau aujourd'hui.",
      }),
    ).toMatchObject({ ok: false, error: expect.stringContaining("{{ville}}") });
    expect(
      await saveTemplate(ctx, "inconnu", { subject: "abc", body: "x".repeat(30) }),
    ).toMatchObject({
      ok: false,
    });
    expect(
      await saveTemplate(ctx, "sequence.1", {
        subject: "Nouveau sujet pour {{entreprise}}",
        body: "Bonjour {{prenom}}, voici un message entièrement réécrit.",
      }),
    ).toEqual({ ok: true });
    expect((await loadTemplate("sequence.1")).subject).toBe("Nouveau sujet pour {{entreprise}}");
    const list = await listTemplates(ctx);
    expect(list.find((t) => t.key === "sequence.1")).toMatchObject({
      customized: true,
      preview: { subject: "Nouveau sujet pour Entreprise Exemple" },
    });
    await resetTemplate(ctx, "sequence.1");
    expect((await loadTemplate("sequence.1")).subject).toContain("vos trois priorités");
  });
});

describe("administration : comptes et journal", () => {
  beforeEach(resetDb);

  it("liste sans secret, déverrouille, déconnecte partout (pas soi-même)", async () => {
    const ctx = await admin();
    const target = await makeUser("cible@exemple.test");
    await db.user.update({
      where: { id: target.id },
      data: { lockedUntil: new Date(Date.now() + 3_600_000), failedLogins: 7 },
    });
    await db.session.create({
      data: {
        tokenHash: "h1",
        userId: target.id,
        expiresAt: new Date(Date.now() + 3_600_000),
        absoluteExpiry: new Date(Date.now() + 7_200_000),
      },
    });
    const users = await listUsers(ctx, "cible");
    expect(users).toHaveLength(1);
    expect(users[0]).toMatchObject({ locked: true, failedLogins: 7, activeSessions: 1 });
    expect(JSON.stringify(users)).not.toMatch(/passwordHash|totpSecret/);

    expect(await unlockUser(ctx, target.id)).toEqual({ ok: true });
    expect(await db.user.findUniqueOrThrow({ where: { id: target.id } })).toMatchObject({
      lockedUntil: null,
      failedLogins: 0,
    });
    expect(await revokeSessions(ctx, target.id)).toEqual({ ok: true, count: 1 });
    expect(await revokeSessions(ctx, ctx.user.id)).toMatchObject({ ok: false });

    const journal = await listAuditLog(ctx, { action: "user." });
    // Le journal n'est jamais vidé entre les tests (immuable) : on isole les entrées de ce test.
    const mine = journal.rows.filter((r) => r.actor === ctx.user.email);
    expect(mine.map((r) => r.action)).toEqual(["user.sessions_revoked", "user.unlocked"]);
    // Filtre invalide ignoré plutôt qu'injecté.
    expect(
      (await listAuditLog(ctx, { action: "x'; drop", before: "abc" })).rows.length,
    ).toBeGreaterThan(0);
  });

  it("vérifie la chaîne et trace la vérification", async () => {
    const ctx = await admin();
    const res = await checkAuditChain(ctx);
    expect(res.total).toBeGreaterThanOrEqual(0);
    const last = await db.auditLog.findFirst({ orderBy: { id: "desc" } });
    expect(last?.action).toBe("audit.verified");
  });
});
