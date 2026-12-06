import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/server/db";
import {
  addNote,
  consentRegisterCsv,
  importLeads,
  moveLead,
  runCrmSequence,
  unsubscribeLead,
} from "@/features/crm/service";
import { ForbiddenError } from "@/server/auth/guard";
import { makeUser, resetDb } from "../support/db";

async function admin() {
  const user = await makeUser();
  return { user, role: "SUPER_ADMIN" as const };
}

const CSV = [
  "Email;Nom;Entreprise;Effectif;Consentement",
  "a@prospect.example;Ana Lopez;Alpha BTP;42;oui",
  "b@prospect.example;Ben Ali;Beta Industrie;1 200;non",
  "pas-un-email;X;Y;1;oui",
  "c@prospect.example;;Gamma;;",
].join("\r\n");

describe("CRM : import CSV", () => {
  beforeEach(resetDb);

  it("crée les prospects, ignore les lignes invalides et ne retient le consentement que sur « oui »", async () => {
    const ctx = await admin();
    const res = await importLeads(ctx, CSV, "salon.csv");
    expect(res).toMatchObject({ ok: true, created: 3, updated: 0 });
    if (!res.ok) return;
    expect(res.errors).toEqual([{ line: 4, reason: "email invalide" }]);
    const a = await db.lead.findUniqueOrThrow({ where: { email: "a@prospect.example" } });
    const b = await db.lead.findUniqueOrThrow({ where: { email: "b@prospect.example" } });
    expect(a).toMatchObject({
      marketingOptIn: true,
      headcount: 42,
      company: "Alpha BTP",
      source: "import:salon.csv",
    });
    expect(b).toMatchObject({ marketingOptIn: false, headcount: 1200 });
    const consents = await db.consent.findMany({ where: { purpose: "marketing" } });
    expect(consents.map((c) => c.email)).toEqual(["a@prospect.example"]);
  });

  it("met à jour sans toucher à l'étape et ne réabonne jamais une adresse désinscrite", async () => {
    const ctx = await admin();
    await importLeads(ctx, CSV, "1.csv");
    const a = await db.lead.findUniqueOrThrow({ where: { email: "a@prospect.example" } });
    await moveLead(ctx, a.id, "MEETING");
    await unsubscribeLead(ctx, a.id);
    const res = await importLeads(ctx, CSV, "2.csv");
    expect(res).toMatchObject({ ok: true, created: 0, updated: 3 });
    const after = await db.lead.findUniqueOrThrow({ where: { email: "a@prospect.example" } });
    expect(after.stage).toBe("MEETING");
    expect(after.marketingOptIn).toBe(false);
    expect(after.unsubscribedAt).not.toBeNull();
  });

  it("refuse un fichier sans colonne email ou trop long", async () => {
    const ctx = await admin();
    expect(await importLeads(ctx, "nom;entreprise\nX;Y", "x.csv")).toMatchObject({ ok: false });
    const big = ["email", ...Array.from({ length: 2001 }, (_, i) => `p${i}@x.example`)].join("\n");
    expect(await importLeads(ctx, big, "big.csv")).toMatchObject({ ok: false });
  });
});

describe("CRM : séquence, pipeline, registre", () => {
  beforeEach(resetDb);

  it("envoie l'étape due une seule fois, jamais aux désinscrits ni sans consentement", async () => {
    const old = new Date(Date.now() - 3 * 86_400_000);
    const ok = await db.lead.create({
      data: { email: "ok@x.example", source: "diagnostic", marketingOptIn: true, createdAt: old },
    });
    await db.lead.create({
      data: { email: "non@x.example", source: "diagnostic", marketingOptIn: false, createdAt: old },
    });
    await db.lead.create({
      data: { email: "sup@x.example", source: "diagnostic", marketingOptIn: true, createdAt: old },
    });
    await db.emailSuppression.create({ data: { email: "sup@x.example", reason: "unsubscribe" } });

    expect(await runCrmSequence()).toEqual({ sent: 1 });
    expect(await runCrmSequence()).toEqual({ sent: 0 });
    const after = await db.lead.findUniqueOrThrow({ where: { id: ok.id } });
    expect(after.sequenceStep).toBe(1);
    expect(await db.leadActivity.count({ where: { leadId: ok.id, kind: "email" } })).toBe(1);
  });

  it("trace les changements d'étape et les notes, refuse les autres rôles", async () => {
    const ctx = await admin();
    const lead = await db.lead.create({ data: { email: "p@x.example", source: "salon" } });
    expect(await moveLead(ctx, lead.id, "CONTACTED")).toEqual({ ok: true });
    expect(await addNote(ctx, lead.id, { note: "Rappeler", followUp: "2026-12-20" })).toEqual({
      ok: true,
    });
    expect(await addNote(ctx, lead.id, { note: "  " })).toMatchObject({ ok: false });
    const acts = await db.leadActivity.findMany({ where: { leadId: lead.id } });
    expect(acts.map((a) => a.kind).sort()).toEqual(["note", "stage"]);
    expect(
      (await db.lead.findUniqueOrThrow({ where: { id: lead.id } })).nextFollowUpAt?.toISOString(),
    ).toBe("2026-12-20T09:00:00.000Z");
    const user = await makeUser();
    for (const role of [null, "CONSULTANT", "PRESCRIBER", "CLIENT_OWNER"] as const)
      await expect(moveLead({ user, role }, lead.id, "WON")).rejects.toBeInstanceOf(ForbiddenError);
    await expect(moveLead(ctx, lead.id, "INCONNU")).rejects.toThrow();
  });

  it("exporte le registre des consentements, retraits compris", async () => {
    const ctx = await admin();
    await importLeads(ctx, CSV, "r.csv");
    const a = await db.lead.findUniqueOrThrow({ where: { email: "a@prospect.example" } });
    await unsubscribeLead(ctx, a.id);
    const csv = await consentRegisterCsv(ctx);
    expect(csv).toContain("a@prospect.example");
    expect(csv).toContain("accordé");
    expect(csv).toContain("retiré");
  });
});
