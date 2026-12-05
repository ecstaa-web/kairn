import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { ForbiddenError } from "@/server/auth/guard";
import {
  buildBundleFromFiles,
  bundleChecksum,
  publishBundle,
  latestPublishedVersion,
} from "@/features/audit/referential";
import { bundleQuestions } from "@/features/audit/bundle";
import {
  getAssessmentView,
  saveAnswer,
  answerHistory,
  validateAssessment,
} from "@/features/audit/service";
import { completeAction, listActions, moveAction, updateAction } from "@/features/actions/service";
import { makeCtx, resetDb } from "../support/db";

describe("référentiels", () => {
  beforeEach(resetDb);

  it("respecte les volumes minimaux par domaine", () => {
    const b = buildBundleFromFiles();
    const count = (d: string) => b.domains.find((x) => x.domain === d)!.questions.length;
    expect(count("einvoicing")).toBeGreaterThanOrEqual(15);
    expect(count("cyber")).toBeGreaterThanOrEqual(25);
    expect(count("gdpr")).toBeGreaterThanOrEqual(15);
    expect(b.domains.find((x) => x.domain === "nis2")!.indicative).toBe(true);
  });

  it("publie de façon idempotente et versionne un contenu modifié", async () => {
    const b = buildBundleFromFiles();
    const v1 = await publishBundle(b);
    const again = await publishBundle(b);
    expect(again.id).toBe(v1.id);
    const changed = structuredClone(b);
    changed.domains[0]!.questions[0]!.text += " (révisé)";
    expect(bundleChecksum(changed)).not.toBe(bundleChecksum(b));
    const v2 = await publishBundle(changed);
    expect(v2.id).not.toBe(v1.id);
    expect(v2.version).toBe(`${b.version}-2`);
    expect((await latestPublishedVersion()).id).toBe(v2.id);
  });
});

describe("moteur d'audit", () => {
  beforeEach(resetDb);

  it("sauvegarde une réponse avec révision, crée l'action et la clôt quand la réponse passe à oui", async () => {
    const ctx = await makeCtx();
    const q = "cy-mfa-mail";
    const r1 = await saveAnswer(ctx, { questionId: q, value: "no" });
    expect(r1.ok).toBe(true);
    let actions = await listActions(ctx);
    expect(actions).toHaveLength(1);
    expect(actions[0]!.gain).toBeGreaterThanOrEqual(0);
    const r2 = await saveAnswer(ctx, {
      questionId: q,
      value: "yes",
      comment: "Activée le 2 décembre",
    });
    expect(r2.ok && r2.score.domains.cyber!.score).toBe(100);
    actions = await listActions(ctx);
    expect(actions[0]!.status).toBe("DONE");
    expect((await answerHistory(ctx, q)).map((r) => r.value)).toEqual(["yes", "no"]);
  });

  it("ne crée pas de révision si rien ne change", async () => {
    const ctx = await makeCtx();
    await saveAnswer(ctx, { questionId: "cy-mfa-mail", value: "partial" });
    await saveAnswer(ctx, { questionId: "cy-mfa-mail", value: "partial" });
    expect(await db.answerRevision.count()).toBe(1);
  });

  it("refuse une question inconnue ou une valeur invalide", async () => {
    const ctx = await makeCtx();
    expect(await saveAnswer(ctx, { questionId: "inexistante", value: "yes" })).toMatchObject({
      ok: false,
    });
    expect(await saveAnswer(ctx, { questionId: "cy-mfa-mail", value: "peut-être" })).toMatchObject({
      ok: false,
    });
  });

  it("terminer une action fait monter le score en direct", async () => {
    const ctx = await makeCtx();
    const view = await getAssessmentView(ctx);
    for (const q of bundleQuestions(view.bundle).filter((x) => x.domain === "cyber"))
      await saveAnswer(ctx, { questionId: q.id, value: "no" });
    const action = (await listActions(ctx)).sort((a, b) => b.priority - a.priority)[0]!;
    const res = await completeAction(ctx, action.id);
    expect(res.ok).toBe(true);
    if (!res.ok || !res.score) throw new Error("score attendu");
    expect(res.score.global!).toBeGreaterThan(res.previousGlobal!);
    expect(await db.scoreSnapshot.count()).toBeGreaterThan(1);
  });

  it("rouvrir une action terminée restaure la réponse précédente", async () => {
    const ctx = await makeCtx();
    await saveAnswer(ctx, { questionId: "cy-mfa-mail", value: "partial" });
    const [action] = await listActions(ctx);
    await completeAction(ctx, action!.id);
    await moveAction(ctx, { id: action!.id, status: "IN_PROGRESS" });
    const view = await getAssessmentView(ctx);
    expect(view.answers["cy-mfa-mail"]).toBe("partial");
    expect((await listActions(ctx))[0]!.status).toBe("IN_PROGRESS");
  });

  it("un audit validé n'est plus modifiable", async () => {
    const ctx = await makeCtx();
    await saveAnswer(ctx, { questionId: "cy-mfa-mail", value: "no" });
    await validateAssessment({ ...ctx, role: "CONSULTANT" });
    expect(await saveAnswer(ctx, { questionId: "cy-mfa-mail", value: "yes" })).toMatchObject({
      ok: false,
    });
  });

  it("le contributeur ne peut pas valider ; le prescripteur n'accède à rien", async () => {
    const contributor = await makeCtx("CLIENT_CONTRIBUTOR");
    await expect(validateAssessment(contributor)).rejects.toBeInstanceOf(ForbiddenError);
    const prescriber = await makeCtx("PRESCRIBER");
    await expect(getAssessmentView(prescriber)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(
      saveAnswer(prescriber, { questionId: "cy-mfa-mail", value: "yes" }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("isolation : une organisation ne peut ni lire ni modifier les actions d'une autre", async () => {
    const a = await makeCtx("CLIENT_OWNER", "A");
    const b = await makeCtx("CLIENT_OWNER", "B");
    await saveAnswer(b, { questionId: "cy-mfa-mail", value: "no" });
    const [actionB] = await listActions(b);
    expect(await listActions(a)).toHaveLength(0);
    expect(await completeAction(a, actionB!.id)).toMatchObject({ ok: false });
    expect(await moveAction(a, { id: actionB!.id, status: "DONE" })).toMatchObject({ ok: false });
    expect(await updateAction(a, { id: actionB!.id, dueAt: "2027-01-01" })).toMatchObject({
      ok: false,
    });
    expect((await listActions(b))[0]!.status).toBe("TODO");
  });

  it("le responsable d'une action doit appartenir à l'organisation", async () => {
    const a = await makeCtx("CLIENT_OWNER", "A");
    const b = await makeCtx("CLIENT_OWNER", "B");
    await saveAnswer(a, { questionId: "cy-mfa-mail", value: "no" });
    const [action] = await listActions(a);
    expect(await updateAction(a, { id: action!.id, ownerId: b.user.id })).toMatchObject({
      ok: false,
    });
    expect(await updateAction(a, { id: action!.id, ownerId: a.user.id })).toMatchObject({
      ok: true,
    });
  });
});
