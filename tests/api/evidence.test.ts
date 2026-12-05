import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { ForbiddenError } from "@/server/auth/guard";
import {
  deleteEvidence,
  listEvidence,
  readEvidence,
  uploadEvidence,
} from "@/features/evidence/service";
import { saveAnswer } from "@/features/audit/service";
import { makeCtx, resetDb } from "../support/db";

const pdf = (text = "contenu") => ({
  name: "Attestation.pdf",
  bytes: Buffer.from(`%PDF-1.7\n${text}\n%%EOF`),
});
const EICAR = "X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*";

describe("coffre de preuves", () => {
  beforeEach(resetDb);

  it("dépose, analyse, rattache à une réponse et restitue le fichier intact", async () => {
    const ctx = await makeCtx();
    await saveAnswer(ctx, { questionId: "cy-mfa-mail", value: "yes" });
    const res = await uploadEvidence(ctx, pdf(), {
      title: "Console MFA",
      questionId: "cy-mfa-mail",
      validUntil: "2027-06-30",
    });
    expect(res).toMatchObject({ ok: true, status: "CLEAN" });
    if (!res.ok) return;
    const [ev] = await listEvidence(ctx);
    expect(ev!.answers[0]!.answer.questionId).toBe("cy-mfa-mail");
    expect(ev!.storageKey).toMatch(new RegExp(`^org/${ctx.org.id}/[0-9a-f-]{36}\\.pdf$`));
    const read = await readEvidence(ctx, res.id);
    expect(read?.bytes.equals(pdf().bytes)).toBe(true);
  });

  it("met en quarantaine un fichier infecté (EICAR) et ne le sert jamais", async () => {
    const ctx = await makeCtx();
    const res = await uploadEvidence(
      ctx,
      { name: "test.txt", bytes: Buffer.from(EICAR) },
      { title: "Test antivirus" },
    );
    expect(res).toMatchObject({ ok: true, status: "INFECTED" });
    if (!res.ok) return;
    expect(await readEvidence(ctx, res.id)).toBeNull();
    expect(
      await db.auditLog.count({ where: { action: "evidence.rejected_malware" } }),
    ).toBeGreaterThan(0);
  });

  it("refuse un format non autorisé ou un fichier trop lourd", async () => {
    const ctx = await makeCtx();
    expect(
      await uploadEvidence(
        ctx,
        { name: "x.pdf", bytes: Buffer.from("MZ\x90\x00") },
        { title: "Exe" },
      ),
    ).toMatchObject({ ok: false });
    expect(
      await uploadEvidence(
        ctx,
        { name: "x.pdf", bytes: Buffer.alloc(15 * 1024 * 1024 + 1, 0x25) },
        { title: "Lourd" },
      ),
    ).toMatchObject({ ok: false });
  });

  it("refuse le rattachement à une question sans réponse", async () => {
    const ctx = await makeCtx();
    expect(
      await uploadEvidence(ctx, pdf(), { title: "Preuve", questionId: "cy-mfa-mail" }),
    ).toMatchObject({ ok: false });
  });

  it("isolation : une organisation ne lit ni ne supprime les preuves d'une autre", async () => {
    const a = await makeCtx("CLIENT_OWNER", "A");
    const b = await makeCtx("CLIENT_OWNER", "B");
    const res = await uploadEvidence(b, pdf(), { title: "Preuve de B" });
    if (!res.ok) throw new Error(res.error);
    expect(await listEvidence(a)).toHaveLength(0);
    expect(await readEvidence(a, res.id)).toBeNull();
    expect(await deleteEvidence(a, res.id)).toBe(false);
    expect(await readEvidence(b, res.id)).not.toBeNull();
  });

  it("le contributeur dépose mais ne supprime pas ; le prescripteur ne lit rien", async () => {
    const contributor = await makeCtx("CLIENT_CONTRIBUTOR");
    const res = await uploadEvidence(contributor, pdf(), { title: "Preuve" });
    if (!res.ok) throw new Error(res.error);
    await expect(deleteEvidence(contributor, res.id)).rejects.toBeInstanceOf(ForbiddenError);
    const prescriber = await makeCtx("PRESCRIBER");
    await expect(listEvidence(prescriber)).rejects.toBeInstanceOf(ForbiddenError);
  });
});
