import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { getDiagnostic } from "@/content/load";
import { requestDiagnosticReport, submitDiagnostic } from "@/features/diagnostic/service";
import { resetDb, makeUser } from "../support/db";

const answers = () =>
  Object.fromEntries(
    getDiagnostic().questions.map((q, i) => [
      q.id,
      (["yes", "partial", "no", "unknown"] as const)[i % 4],
    ]),
  );
const ip = () => `ip-${Math.random()}`;

describe("diagnostic public", () => {
  beforeEach(resetDb);

  it("calcule, enregistre et renvoie trois actions", async () => {
    const res = await submitDiagnostic({ answers: answers(), sector: "btp" }, ip());
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.result.global).toBeGreaterThanOrEqual(0);
    expect(res.result.global).toBeLessThanOrEqual(100);
    expect(res.result.actions.length).toBeLessThanOrEqual(3);
    expect(await db.publicDiagnostic.count()).toBe(1);
  });

  it("refuse un diagnostic incomplet ou une question inconnue", async () => {
    const a = answers();
    const [first] = Object.keys(a);
    delete a[first!];
    expect(await submitDiagnostic({ answers: a }, ip())).toEqual({ ok: false, error: "invalid" });
    expect(await submitDiagnostic({ answers: { ...answers(), intrus: "yes" } }, ip())).toEqual({
      ok: false,
      error: "invalid",
    });
  });

  it("limite le débit par IP", async () => {
    const same = ip();
    for (let i = 0; i < 20; i++)
      expect((await submitDiagnostic({ answers: answers() }, same)).ok).toBe(true);
    expect(await submitDiagnostic({ answers: answers() }, same)).toEqual({
      ok: false,
      error: "rate_limited",
    });
  });

  it("exige le consentement, crée le lead et trace les consentements versionnés", async () => {
    const res = await submitDiagnostic({ answers: answers() }, ip());
    if (!res.ok) throw new Error("diagnostic refusé");
    const refused = await requestDiagnosticReport(
      { token: res.token, email: "lead@exemple.test", consent: false },
      ip(),
    );
    expect(refused.ok).toBe(false);
    expect(await db.lead.count()).toBe(0);

    const ok = await requestDiagnosticReport(
      { token: res.token, email: "Lead@Exemple.test", consent: true, marketing: true },
      ip(),
    );
    expect(ok).toEqual({ ok: true });
    const lead = await db.lead.findUniqueOrThrow({
      where: { email: "lead@exemple.test" },
      include: { diagnostics: true },
    });
    expect(lead.marketingOptIn).toBe(true);
    expect(lead.diagnostics).toHaveLength(1);
    const consents = await db.consent.findMany({ where: { email: "lead@exemple.test" } });
    expect(consents.map((c) => c.purpose).sort()).toEqual(["diagnostic_report", "marketing"]);
    expect(consents.every((c) => c.version && c.granted)).toBe(true);
  });

  it("rejette un jeton falsifié", async () => {
    const res = await submitDiagnostic({ answers: answers() }, ip());
    if (!res.ok) throw new Error("diagnostic refusé");
    const [id] = res.token.split(".");
    const forged = await requestDiagnosticReport(
      { token: `${id}.${"0".repeat(32)}`, email: "x@exemple.test", consent: true },
      ip(),
    );
    expect(forged).toEqual({ ok: false, error: "not_found" });
  });

  it("attribue le lead au prescripteur du lien de parrainage", async () => {
    const user = await makeUser();
    const prescriber = await db.prescriber.create({
      data: { userId: user.id, firmName: "Cabinet Test", kind: "expert-comptable", code: "TEST26" },
    });
    const res = await submitDiagnostic({ answers: answers() }, ip());
    if (!res.ok) throw new Error("diagnostic refusé");
    await requestDiagnosticReport(
      { token: res.token, email: "p@exemple.test", consent: true, prescriberCode: "TEST26" },
      ip(),
    );
    expect(
      (await db.lead.findUniqueOrThrow({ where: { email: "p@exemple.test" } })).prescriberCode,
    ).toBe("TEST26");
    expect(await db.referral.count({ where: { prescriberId: prescriber.id } })).toBe(1);
  });
});

describe("désinscription", () => {
  beforeEach(resetDb);
  it("valide le jeton, supprime l'adresse des envois marketing et trace le retrait", async () => {
    const { unsubscribeToken, verifyUnsubscribeToken, unsubscribe } =
      await import("@/server/email/unsubscribe");
    await db.lead.create({
      data: { email: "u@exemple.test", source: "test", marketingOptIn: true },
    });
    const token = unsubscribeToken("U@exemple.test");
    expect(verifyUnsubscribeToken(token)).toBe("u@exemple.test");
    expect(verifyUnsubscribeToken(token.replace(/.$/, "0"))).toBeNull();
    await unsubscribe("u@exemple.test", "test");
    await unsubscribe("u@exemple.test", "test"); // idempotent
    expect(await db.emailSuppression.count()).toBe(1);
    const lead = await db.lead.findUniqueOrThrow({ where: { email: "u@exemple.test" } });
    expect(lead.marketingOptIn).toBe(false);
    expect(lead.unsubscribedAt).not.toBeNull();
    const { deliverEmail } = await import("@/server/email/transport");
    expect(
      await deliverEmail({
        to: "u@exemple.test",
        subject: "s",
        html: "h",
        text: "t",
        marketing: true,
      }),
    ).toBe("suppressed");
  });
});
