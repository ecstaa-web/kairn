import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { requestPasswordReset, resetPassword, signup } from "@/features/auth/service";
import { signedToken } from "@/server/security/crypto";
import { verifyPassword } from "@/server/auth/password";
import { resetDb, makeUser } from "../support/db";

const ip = () => `ip-${Math.random()}`;
const valid = (over: Record<string, unknown> = {}) => ({
  name: "Prénom Nom",
  email: `dirigeant-${Math.random().toString(36).slice(2)}@exemple.test`,
  password: "Une-phrase-solide-2026",
  company: "Entreprise Exemple",
  siren: "552 100 554",
  sector: "btp",
  headcount: "42",
  terms: true,
  marketing: false,
  ...over,
});

describe("inscription", () => {
  beforeEach(resetDb);

  it("crée l'utilisateur, l'organisation en onboarding, l'appartenance dirigeant et le consentement CGU", async () => {
    const res = await signup(valid(), ip());
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const org = await db.organization.findUniqueOrThrow({ where: { id: res.organizationId } });
    expect(org.status).toBe("ONBOARDING");
    expect(org.siren).toBe("552100554");
    const m = await db.membership.findFirstOrThrow({ where: { organizationId: org.id } });
    expect(m.role).toBe("CLIENT_OWNER");
    const consents = await db.consent.findMany({ where: { organizationId: org.id } });
    expect(consents.map((c) => c.purpose)).toEqual(["terms"]);
    expect(consents[0]!.version).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("refuse un SIREN dont la clé de Luhn est fausse", async () => {
    const res = await signup(valid({ siren: "552100555" }), ip());
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.fields?.siren).toBeDefined();
  });

  it("exige l'acceptation des conditions", async () => {
    const res = await signup(valid({ terms: false }), ip());
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.fields?.terms).toBeDefined();
    expect(await db.user.count()).toBe(0);
  });

  it("répond de façon neutre pour un email ou un SIREN déjà inscrit, sans rien créer", async () => {
    const first = valid();
    expect((await signup(first, ip())).ok).toBe(true);
    const sameEmail = await signup(valid({ email: first.email, siren: "443061841" }), ip());
    const sameSiren = await signup(valid(), ip());
    expect(sameEmail.ok).toBe(false);
    expect(sameSiren.ok).toBe(false);
    if (!sameEmail.ok && !sameSiren.ok) expect(sameEmail.error).toBe(sameSiren.error);
    expect(await db.organization.count()).toBe(1);
  });

  it("enregistre le consentement marketing seulement s'il est donné", async () => {
    const res = await signup(valid({ marketing: true }), ip());
    if (!res.ok) throw new Error("inscription refusée");
    const purposes = (await db.consent.findMany({ where: { organizationId: res.organizationId } }))
      .map((c) => c.purpose)
      .sort();
    expect(purposes).toEqual(["marketing", "terms"]);
  });

  it("rattache le parrainage d'un prescripteur existant", async () => {
    const u = await makeUser();
    await db.prescriber.create({
      data: {
        userId: u.id,
        firmName: "Cabinet",
        kind: "expert-comptable",
        code: "TESTCODE",
        commissionRate: 0.1,
      },
    });
    const res = await signup(valid({ prescriberCode: "TESTCODE" }), ip());
    if (!res.ok) throw new Error("inscription refusée");
    const org = await db.organization.findUniqueOrThrow({
      where: { id: res.organizationId },
      include: { referral: true },
    });
    expect(org.referral?.status).toBe("SIGNED_UP");
  });

  it("limite le débit par IP", async () => {
    const same = ip();
    for (let i = 0; i < 5; i++) await signup(valid({ siren: "bad" }), same);
    const res = await signup(valid(), same);
    expect(res).toMatchObject({ ok: false });
    expect(await db.user.count()).toBe(0);
  });
});

describe("réinitialisation du mot de passe", () => {
  beforeEach(resetDb);

  async function withReset(expiresInMs = 60_000) {
    const user = await makeUser();
    const { token, tokenHash } = signedToken();
    await db.passwordReset.create({
      data: { userId: user.id, tokenHash, expiresAt: new Date(Date.now() + expiresInMs) },
    });
    return { user, token };
  }

  it("change le mot de passe, révoque les sessions et ne sert qu'une fois", async () => {
    const { user, token } = await withReset();
    await db.session.create({
      data: {
        userId: user.id,
        tokenHash: `h-${Math.random()}`,
        expiresAt: new Date(Date.now() + 1e6),
        absoluteExpiry: new Date(Date.now() + 1e7),
      },
    });
    expect(await resetPassword(token, "Nouvelle-phrase-2026!", ip())).toEqual({ ok: true });
    const after = await db.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(await verifyPassword(after.passwordHash, "Nouvelle-phrase-2026!")).toBe(true);
    expect(await db.session.count({ where: { userId: user.id } })).toBe(0);
    expect((await resetPassword(token, "Encore-une-autre-2026!", ip())).ok).toBe(false);
  });

  it("refuse un jeton falsifié ou expiré", async () => {
    const { token } = await withReset(-1000);
    expect((await resetPassword(token, "Nouvelle-phrase-2026!", ip())).ok).toBe(false);
    expect(
      (
        await resetPassword(
          `${token.split(".")[0]}.fausse-signature`,
          "Nouvelle-phrase-2026!",
          ip(),
        )
      ).ok,
    ).toBe(false);
  });

  it("ne révèle pas si l'adresse existe", async () => {
    await expect(requestPasswordReset("inconnu@exemple.test", ip())).resolves.toBeUndefined();
    const user = await makeUser();
    await expect(requestPasswordReset(user.email, ip())).resolves.toBeUndefined();
    expect(await db.passwordReset.count({ where: { userId: user.id } })).toBe(1);
  });
});
