import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { signup } from "@/features/auth/service";
import {
  commissionsCsv,
  getPartnerDashboard,
  getSharing,
  recordClick,
  setSharing,
  signReferral,
  verifyReferralCookie,
} from "@/features/referral/service";
import { ForbiddenError } from "@/server/auth/guard";
import { tenantDb } from "@/server/tenant";
import { makeUser, resetDb } from "../support/db";

let n = 0;
async function makePrescriber(code: string) {
  const user = await db.user.update({
    where: { id: (await makeUser()).id },
    data: { platformRole: "PRESCRIBER" },
  });
  const prescriber = await db.prescriber.create({
    data: { userId: user.id, firmName: `Cabinet ${code}`, kind: "expert-comptable", code },
  });
  return { user, prescriber, ctx: { user, role: "PRESCRIBER" as const } };
}

async function signupWith(opts: { code?: string; click?: string | null }) {
  n += 1;
  const sirens = ["552100554", "443061841", "732829320", "542051180", "775670417"];
  const email = `dir${n}-${Date.now()}@exemple.test`;
  const res = await signup(
    {
      name: "Prénom Nom",
      email,
      password: "Une-phrase-solide-2026",
      company: `Entreprise ${n}`,
      siren: sirens[n % sirens.length],
      sector: "btp",
      headcount: "40",
      terms: true,
      prescriberCode: opts.code,
    },
    `ip-${Math.random()}`,
    opts.click ?? null,
  );
  if (!res.ok) throw new Error(res.error);
  const org = await db.organization.findUniqueOrThrow({ where: { id: res.organizationId } });
  const user = await db.user.findUniqueOrThrow({ where: { id: res.userId } });
  return { org, user, ctx: { org, user, role: "CLIENT_OWNER" as const, tdb: tenantDb(org.id) } };
}

async function giveScore(organizationId: string, global: number) {
  const ref = await db.referential.upsert({
    where: { key: "test" },
    update: {},
    create: { key: "test", title: "Test" },
  });
  const version = await db.referentialVersion.upsert({
    where: { referentialId_version: { referentialId: ref.id, version: "1" } },
    update: {},
    create: { referentialId: ref.id, version: "1", content: {}, checksum: "x" },
  });
  const assessment = await db.assessment.create({
    data: { organizationId, referentialVersionId: version.id },
  });
  await db.scoreSnapshot.create({
    data: {
      organizationId,
      assessmentId: assessment.id,
      global,
      domains: { cyber: global },
      reason: "test",
    },
  });
}

describe("prescripteurs : attribution", () => {
  beforeEach(resetDb);

  it("trace un clic par visiteur et signe le cookie d'attribution", async () => {
    const { prescriber } = await makePrescriber("CABA01");
    const first = await recordClick("caba01", "ip1", undefined);
    expect(first?.cookie).toBeTruthy();
    const id = verifyReferralCookie(first!.cookie);
    expect(id).toBeTruthy();
    const again = await recordClick("CABA01", "ip1", first!.cookie!);
    expect(again?.cookie).toBeNull();
    expect(await db.referral.count({ where: { prescriberId: prescriber.id } })).toBe(1);
    expect(await recordClick("INCONNU1", "ip1", undefined)).toBeNull();
    expect(verifyReferralCookie(`${id}.signature-fausse`)).toBeNull();
    expect(verifyReferralCookie(signReferral("autre-id"))).toBe("autre-id");
  });

  it("rattache l'inscription au clic du prescripteur, sans créer de doublon", async () => {
    const { prescriber } = await makePrescriber("CABB02");
    const click = await recordClick("CABB02", "ip2", undefined);
    const clickId = verifyReferralCookie(click!.cookie);
    const { org } = await signupWith({ click: clickId });
    expect(org.referralId).toBe(clickId);
    const ref = await db.referral.findUniqueOrThrow({ where: { id: clickId! } });
    expect(ref.status).toBe("SIGNED_UP");
    expect(await db.referral.count({ where: { prescriberId: prescriber.id } })).toBe(1);
  });

  it("un code explicite l'emporte sur le clic d'un autre prescripteur", async () => {
    await makePrescriber("CABC03");
    const other = await makePrescriber("CABD04");
    const click = await recordClick("CABC03", "ip3", undefined);
    const { org } = await signupWith({
      code: "CABD04",
      click: verifyReferralCookie(click!.cookie),
    });
    const ref = await db.referral.findUniqueOrThrow({ where: { id: org.referralId! } });
    expect(ref.prescriberId).toBe(other.prescriber.id);
  });

  it("un clic déjà rattaché à une organisation n'est pas réutilisé", async () => {
    await makePrescriber("CABE05");
    const click = await recordClick("CABE05", "ip4", undefined);
    const id = verifyReferralCookie(click!.cookie);
    const a = await signupWith({ click: id });
    const b = await signupWith({ click: id });
    expect(a.org.referralId).toBe(id);
    expect(b.org.referralId).toBeNull();
  });
});

describe("prescripteurs : espace partenaire et consentement", () => {
  beforeEach(resetDb);

  it("ne montre le score qu'avec un consentement actif, et le retrait est immédiat", async () => {
    const { ctx: partner } = await makePrescriber("CABF06");
    const client = await signupWith({ code: "CABF06" });
    await giveScore(client.org.id, 64);

    let dash = await getPartnerDashboard(partner);
    expect(dash!.clients).toHaveLength(1);
    expect(dash!.clients[0]!.score).toBeNull();

    expect((await setSharing(client.ctx, true, null)).ok).toBe(true);
    dash = await getPartnerDashboard(partner);
    expect(dash!.clients[0]!.score?.global).toBe(64);
    expect((await getSharing(client.ctx))?.grantedAt).toBeTruthy();

    await setSharing(client.ctx, false, null);
    dash = await getPartnerDashboard(partner);
    expect(dash!.clients[0]!.score).toBeNull();
    const consents = await db.consent.findMany({
      where: { organizationId: client.org.id, purpose: "partage-prescripteur-score" },
      orderBy: { createdAt: "asc" },
    });
    expect(consents.map((c) => c.granted)).toEqual([true, false]);
  });

  it("un prescripteur ne voit que ses propres clients et commissions", async () => {
    const a = await makePrescriber("CABG07");
    const b = await makePrescriber("CABH08");
    const client = await signupWith({ code: "CABG07" });
    await db.commission.create({
      data: {
        prescriberId: a.prescriber.id,
        referralId: client.org.referralId!,
        period: "2026-11",
        baseCents: 30000,
        amountCents: 3000,
      },
    });
    expect((await getPartnerDashboard(b.ctx))!.clients).toHaveLength(0);
    expect(await commissionsCsv(b.ctx)).not.toContain("2026-11");
    const csv = await commissionsCsv(a.ctx, "2026-11");
    expect(csv).toContain("2026-11");
    expect(csv).toContain("300,00");
    expect(csv).toContain("30,00");
  });

  it("refuse l'espace partenaire aux autres rôles et le partage aux contributeurs", async () => {
    const user = await makeUser();
    await expect(getPartnerDashboard({ user, role: null })).rejects.toBeInstanceOf(ForbiddenError);
    await expect(getPartnerDashboard({ user, role: "CONSULTANT" })).rejects.toBeInstanceOf(
      ForbiddenError,
    );
    await makePrescriber("CABI09");
    const client = await signupWith({ code: "CABI09" });
    await expect(
      setSharing({ ...client.ctx, role: "CLIENT_CONTRIBUTOR" }, true, null),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });
});
