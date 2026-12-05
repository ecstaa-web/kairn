import { beforeEach, describe, expect, it } from "vitest";
import { writeFileSync } from "node:fs";
import { createReport, getReport, listReports } from "@/features/reports/data";
import { createShareLink, resolveSharedReport, revokeShareLink } from "@/features/reports/share";
import { renderReportPdf } from "@/server/pdf/report-pdf";
import { saveAnswer } from "@/features/audit/service";
import { buildBundleFromFiles } from "@/features/audit/referential";
import { bundleQuestions } from "@/features/audit/bundle";
import { ForbiddenError } from "@/server/auth/guard";
import { exportCsv } from "@/features/reports/csv";
import { db } from "@/server/db";
import { makeCtx, resetDb } from "../support/db";

const pages = (pdf: Buffer) => (pdf.toString("latin1").match(/\/Type \/Page[^s]/g) ?? []).length;

async function answeredCtx() {
  const ctx = await makeCtx();
  const values = ["yes", "partial", "no", "yes", "unknown"] as const;
  for (const [i, q] of bundleQuestions(buildBundleFromFiles()).entries())
    await saveAnswer(ctx, { questionId: q.id, value: values[i % values.length] });
  return ctx;
}

describe("rapports", () => {
  beforeEach(resetDb);

  it("produit une synthèse PDF de 2 à 3 pages et un rapport détaillé plus long", async () => {
    const ctx = await answeredCtx();
    const exec = await createReport(ctx, "EXECUTIVE");
    const detailed = await createReport(ctx, "DETAILED");
    const execPdf = await renderReportPdf((await getReport(ctx, exec.id))!.data);
    const detailedPdf = await renderReportPdf((await getReport(ctx, detailed.id))!.data);
    expect(execPdf.subarray(0, 5).toString()).toBe("%PDF-");
    expect(pages(execPdf)).toBeGreaterThanOrEqual(2);
    expect(pages(execPdf)).toBeLessThanOrEqual(3);
    expect(pages(detailedPdf)).toBeGreaterThan(pages(execPdf));
    if (process.env.KEEP_PDF) {
      writeFileSync(`${process.env.KEEP_PDF}/synthese.pdf`, execPdf);
      writeFileSync(`${process.env.KEEP_PDF}/detaille.pdf`, detailedPdf);
    }
  }, 60_000);

  it("fige le contenu : un rapport ne change pas quand l'audit évolue", async () => {
    const ctx = await answeredCtx();
    const report = await createReport(ctx, "EXECUTIVE");
    const before = (await getReport(ctx, report.id))!.data.score.global;
    await saveAnswer(ctx, { questionId: "cy-mfa-mail", value: "no" });
    await saveAnswer(ctx, { questionId: "cy-mfa-admin", value: "no" });
    expect((await getReport(ctx, report.id))!.data.score.global).toBe(before);
  });

  it("lien de partage : fonctionne, compte les vues, expire, se révoque, refuse un jeton falsifié", async () => {
    const ctx = await answeredCtx();
    const report = await createReport(ctx, "EXECUTIVE");
    const link = await createShareLink(ctx, { reportId: report.id, days: 7 });
    if (!link.ok) throw new Error(link.error);
    expect((await resolveSharedReport(link.token))?.data.org.name).toBe(ctx.org.name);
    expect((await db.shareLink.findUniqueOrThrow({ where: { id: link.id } })).viewCount).toBe(1);
    expect(await resolveSharedReport(`${link.token.split(".")[0]}.signature-fausse`)).toBeNull();
    await revokeShareLink(ctx, link.id);
    expect(await resolveSharedReport(link.token)).toBeNull();
    const old = await createShareLink(ctx, { reportId: report.id, days: 1 });
    if (!old.ok) throw new Error(old.error);
    await db.shareLink.update({
      where: { id: old.id },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    expect(await resolveSharedReport(old.token)).toBeNull();
  });

  it("isolation et droits : pas de partage du rapport d'une autre organisation, pas de génération par un contributeur", async () => {
    const a = await makeCtx("CLIENT_OWNER", "A");
    const b = await answeredCtx();
    const report = await createReport(b, "EXECUTIVE");
    expect(await getReport(a, report.id)).toBeNull();
    expect(await createShareLink(a, { reportId: report.id })).toMatchObject({ ok: false });
    expect(await listReports(a)).toHaveLength(0);
    const contributor = await makeCtx("CLIENT_CONTRIBUTOR");
    await expect(createReport(contributor, "EXECUTIVE")).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("exports CSV : plan et réponses, séparateur point-virgule, BOM, cellules neutralisées", async () => {
    const ctx = await answeredCtx();
    await saveAnswer(ctx, {
      questionId: "cy-mfa-mail",
      value: "no",
      comment: '=HYPERLINK("http://exemple.test")',
    });
    const plan = await exportCsv(ctx, "plan");
    expect(plan.startsWith("\uFEFFAction;Domaine;")).toBe(true);
    expect(plan.split("\r\n").length).toBeGreaterThan(5);
    const answers = await exportCsv(ctx, "reponses");
    expect(answers).toContain("cy-mfa-mail");
    expect(answers).toContain("'=HYPERLINK");
    expect(answers).not.toMatch(/;=HYPERLINK/);
    const contributor = await makeCtx("CLIENT_CONTRIBUTOR");
    await expect(exportCsv(contributor, "plan")).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("le PDF d'un lien partagé ne compte pas de vue supplémentaire", async () => {
    const ctx = await answeredCtx();
    const report = await createReport(ctx, "EXECUTIVE");
    const link = await createShareLink(ctx, { reportId: report.id });
    if (!link.ok) throw new Error(link.error);
    expect(await resolveSharedReport(link.token, { countView: false })).not.toBeNull();
    expect((await db.shareLink.findUniqueOrThrow({ where: { id: link.id } })).viewCount).toBe(0);
  });
});
