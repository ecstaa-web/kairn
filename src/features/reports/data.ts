import "server-only";
import { z } from "zod";
import { getRegulatoryCalendar, getScoringFile } from "@/content/load";
import { getAssessmentView } from "@/features/audit/service";
import { levelFor } from "@/features/cockpit/data";
import { ANSWER_LABEL } from "@/features/audit/bundle";
import { assertCan } from "@/server/auth/guard";
import { audit } from "@/server/audit-log";
import { legalNotices } from "@/config/company";
import type { Ctx } from "@/server/auth/context";

type ReportCtx = Pick<Ctx, "tdb" | "role" | "user" | "org">;

/**
 * Contenu figé d'un rapport : tout ce qui est affiché (PDF, web) est calculé une fois et stocké.
 * Un rapport partagé ne change donc jamais après coup, même si l'audit évolue.
 */
export const reportDataSchema = z.object({
  kind: z.enum(["EXECUTIVE", "DETAILED"]),
  generatedAt: z.string(),
  org: z.object({
    name: z.string(),
    siren: z.string().nullable(),
    sector: z.string(),
    headcount: z.number(),
  }),
  referentialVersion: z.string(),
  status: z.string(),
  score: z.object({
    global: z.number().nullable(),
    completion: z.number(),
    level: z.string().nullable(),
    health: z.string(),
  }),
  domains: z.array(
    z.object({
      key: z.string(),
      label: z.string(),
      score: z.number().nullable(),
      indicative: z.boolean(),
      answered: z.number(),
      total: z.number(),
      criticalFailures: z.number(),
    }),
  ),
  history: z.array(z.object({ at: z.string(), score: z.number().nullable() })),
  priorities: z.array(
    z.object({
      title: z.string(),
      domain: z.string(),
      gain: z.number(),
      effort: z.number(),
      criticality: z.number(),
      status: z.string(),
      dueAt: z.string().nullable(),
    }),
  ),
  deadlines: z.array(
    z.object({ title: z.string(), date: z.string(), status: z.string(), source: z.string() }),
  ),
  stats: z.object({
    actionsOpen: z.number(),
    actionsDone: z.number(),
    evidences: z.number(),
    evidencesExpired: z.number(),
  }),
  questions: z
    .array(
      z.object({
        id: z.string(),
        domain: z.string(),
        theme: z.string(),
        text: z.string(),
        criticality: z.number(),
        answer: z.string().nullable(),
        comment: z.string().nullable(),
        evidences: z.number(),
      }),
    )
    .default([]),
  notices: z.array(z.string()),
});
export type ReportData = z.infer<typeof reportDataSchema>;

function health(score: number | null) {
  if (score === null) return "Non évalué";
  return score >= 75 ? "Sous contrôle" : score >= 50 ? "À renforcer" : "Prioritaire";
}

export async function buildReportData(
  ctx: ReportCtx,
  kind: "EXECUTIVE" | "DETAILED",
): Promise<ReportData> {
  const view = await getAssessmentView(ctx);
  const scoring = getScoringFile();
  const [snapshots, actions, evidences, expired] = await Promise.all([
    ctx.tdb.scoreSnapshot.findMany({
      where: { assessmentId: view.assessment.id },
      orderBy: { createdAt: "asc" },
      take: 60,
    }),
    ctx.tdb.action.findMany({ orderBy: { priority: "desc" } }),
    ctx.tdb.evidence.count({ where: { deletedAt: null, scanStatus: "CLEAN" } }),
    ctx.tdb.evidence.count({
      where: { deletedAt: null, scanStatus: "CLEAN", validUntil: { lt: new Date() } },
    }),
  ]);
  const open = actions.filter((a) => a.status !== "DONE");
  const now = Date.now();
  const STATUS = {
    DRAFT: "En cours",
    SUBMITTED: "Soumis au consultant",
    VALIDATED: "Validé par le consultant",
  } as const;
  return {
    kind,
    generatedAt: new Date().toISOString(),
    org: {
      name: ctx.org.name,
      siren: ctx.org.siren,
      sector: ctx.org.sector,
      headcount: ctx.org.headcount,
    },
    referentialVersion: view.bundle.version,
    status: STATUS[view.assessment.status],
    score: {
      global: view.score.global,
      completion: view.score.completion,
      level: levelFor(view.score.global).current?.label ?? null,
      health: health(view.score.global),
    },
    domains: view.bundle.domains.map((d) => {
      const r = view.score.domains[d.domain];
      return {
        key: d.domain,
        label: scoring.domains[d.domain]?.label ?? d.title,
        score: r?.score ?? null,
        indicative: d.indicative,
        answered: r?.answered ?? 0,
        total: r?.total ?? d.questions.length,
        criticalFailures: r?.criticalFailures ?? 0,
      };
    }),
    history: snapshots.map((s) => ({ at: s.createdAt.toISOString(), score: s.global })),
    priorities: open.slice(0, kind === "EXECUTIVE" ? 5 : 100).map((a) => ({
      title: a.title,
      domain: scoring.domains[a.domain]?.label ?? a.domain,
      gain: a.gain,
      effort: a.effort,
      criticality: a.criticality,
      status: a.status,
      dueAt: a.dueAt?.toISOString() ?? null,
    })),
    deadlines: getRegulatoryCalendar()
      .filter((e) => e.date && e.date.getTime() > now)
      .filter(
        (e) =>
          e.appliesTo?.maxHeadcount === undefined || ctx.org.headcount <= e.appliesTo.maxHeadcount,
      )
      .slice(0, 4)
      .map((e) => ({
        title: e.title,
        date: e.date!.toISOString(),
        status: e.status === "verified" ? "Vérifiée" : "Hypothèse à confirmer",
        source: e.source,
      })),
    stats: {
      actionsOpen: open.length,
      actionsDone: actions.length - open.length,
      evidences,
      evidencesExpired: expired,
    },
    questions:
      kind === "DETAILED"
        ? view.questions.map((q) => {
            const a = view.answers[q.id];
            return {
              id: q.id,
              domain: scoring.domains[q.domain]?.label ?? q.domain,
              theme: q.theme,
              text: q.text,
              criticality: q.criticality,
              answer: a ? ANSWER_LABEL[a] : null,
              comment: view.details[q.id]?.comment ?? null,
              evidences: view.details[q.id]?.evidences ?? 0,
            };
          })
        : [],
    notices: [
      legalNotices.decisionSupport,
      legalNotices.regulatoryDraft,
      ...(ctx.org.isDemo ? [legalNotices.fictionalData] : []),
    ],
  };
}

/** Génère et enregistre un rapport figé. */
export async function createReport(ctx: ReportCtx, kind: "EXECUTIVE" | "DETAILED") {
  assertCan(ctx, "reports:generate");
  const data = await buildReportData(ctx, kind);
  const report = await ctx.tdb.report.create({
    data: { organizationId: ctx.org.id, kind, data, createdById: ctx.user.id },
  });
  await audit({
    action: "report.generated",
    organizationId: ctx.org.id,
    actorId: ctx.user.id,
    targetType: "Report",
    targetId: report.id,
    metadata: { kind },
  });
  return report;
}

export async function listReports(ctx: ReportCtx) {
  assertCan(ctx, "reports:read");
  return ctx.tdb.report.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    select: { id: true, kind: true, createdAt: true, createdById: true },
  });
}

export async function getReport(ctx: ReportCtx, id: string) {
  assertCan(ctx, "reports:read");
  const r = await ctx.tdb.report.findFirst({ where: { id } });
  if (!r) return null;
  return { ...r, data: reportDataSchema.parse(r.data) };
}
