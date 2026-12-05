import "server-only";
import { z } from "zod";
import { getRegulatoryCalendar, getScoringConfig } from "@/content/load";
import {
  actionPriority,
  computeScores,
  estimateGain,
  type AnswerValue,
  type ScoreResult,
} from "@/features/scoring/engine";
import { assertCan } from "@/server/auth/guard";
import type { Ctx } from "@/server/auth/context";
import type { Assessment } from "@/generated/prisma/client";
import {
  NEEDS_ACTION,
  answerValueSchema,
  bundleQuestions,
  scoringQuestions,
  type BundleQuestion,
  type ReferentialBundle,
} from "./bundle";
import { getBundle, latestPublishedVersion } from "./referential";

type AuditCtx = Pick<Ctx, "tdb" | "role" | "user" | "org">;
export type Answers = Record<string, AnswerValue>;

/** Audit courant de l'organisation : le plus récent, créé sur la dernière version publiée au besoin. */
export async function getCurrentAssessment(ctx: AuditCtx): Promise<Assessment> {
  const existing = await ctx.tdb.assessment.findFirst({ orderBy: { startedAt: "desc" } });
  if (existing) return existing;
  const version = await latestPublishedVersion();
  return ctx.tdb.assessment.create({
    data: { organizationId: ctx.org.id, referentialVersionId: version.id },
  });
}

export async function loadAnswers(ctx: AuditCtx, assessmentId: string) {
  return ctx.tdb.answer.findMany({
    where: { assessmentId },
    select: {
      questionId: true,
      value: true,
      comment: true,
      updatedAt: true,
      _count: { select: { evidences: true } },
    },
  });
}

export function toAnswerMap(rows: { questionId: string; value: string }[]): Answers {
  const out: Answers = {};
  for (const r of rows) {
    const v = answerValueSchema.safeParse(r.value);
    if (v.success) out[r.questionId] = v.data;
  }
  return out;
}

export function scoreFor(bundle: ReferentialBundle, answers: Answers): ScoreResult {
  return computeScores(scoringQuestions(bundle), answers, getScoringConfig());
}

/** Vue complète de l'audit courant (questions figées, réponses, score). */
export async function getAssessmentView(ctx: AuditCtx) {
  assertCan(ctx, "assessment:read");
  const assessment = await getCurrentAssessment(ctx);
  const bundle = await getBundle(assessment.referentialVersionId);
  const rows = await loadAnswers(ctx, assessment.id);
  const answers = toAnswerMap(rows);
  return {
    assessment,
    bundle,
    questions: bundleQuestions(bundle),
    answers,
    details: Object.fromEntries(
      rows.map((r) => [
        r.questionId,
        { comment: r.comment, updatedAt: r.updatedAt, evidences: r._count.evidences },
      ]),
    ),
    score: scoreFor(bundle, answers),
  };
}

/** Échéance suggérée depuis le calendrier réglementaire (jamais codée en dur ; seulement les dates vérifiées). */
function suggestedDue(q: BundleQuestion, headcount: number): Date | null {
  if (!q.calendar) return null;
  const ev = getRegulatoryCalendar().find((e) => e.key === q.calendar);
  if (!ev?.date || ev.status !== "verified") return null;
  if (ev.appliesTo?.maxHeadcount !== undefined && headcount > ev.appliesTo.maxHeadcount)
    return null;
  return ev.date;
}

/**
 * Aligne le plan d'action sur les réponses : une action par question à corriger, gains et
 * priorités recalculés. Une réponse « oui » clôt l'action, « non concerné » retire une action non commencée.
 */
export async function syncActions(
  ctx: AuditCtx,
  bundle: ReferentialBundle,
  answers: Answers,
): Promise<void> {
  const questions = bundleQuestions(bundle);
  const sq = scoringQuestions(bundle);
  const config = getScoringConfig();
  const existing = new Map(
    (await ctx.tdb.action.findMany({ where: { questionId: { not: null } } })).map((a) => [
      a.questionId!,
      a,
    ]),
  );

  for (const q of questions) {
    const value = answers[q.id];
    const action = existing.get(q.id);
    if (value && NEEDS_ACTION.has(value)) {
      const gain = estimateGain(sq, answers, q.id, config);
      const priority = actionPriority({ criticality: q.criticality, gain, effort: q.effort });
      if (!action) {
        await ctx.tdb.action.create({
          data: {
            organizationId: ctx.org.id,
            questionId: q.id,
            domain: q.domain,
            title: q.action,
            description: q.help,
            criticality: q.criticality,
            effort: q.effort,
            gain,
            priority,
            dueAt: suggestedDue(q, ctx.org.headcount),
          },
        });
      } else if (action.status === "DONE") {
        // Régression : la réponse est redevenue négative, l'action est rouverte.
        await ctx.tdb.action.update({
          where: { id: action.id },
          data: { status: "TODO", completedAt: null, validatedAt: null, gain, priority },
        });
      } else if (action.gain !== gain || action.priority !== priority) {
        await ctx.tdb.action.update({ where: { id: action.id }, data: { gain, priority } });
      }
    } else if (value === "yes" && action && action.status !== "DONE") {
      await ctx.tdb.action.update({
        where: { id: action.id },
        data: { status: "DONE", completedAt: new Date() },
      });
    } else if (value === "na" && action && action.status === "TODO") {
      await ctx.tdb.action.delete({ where: { id: action.id } });
    }
  }
}

/** Enregistre un instantané de score quand le global ou un domaine change. */
export async function snapshotIfChanged(
  ctx: AuditCtx,
  assessmentId: string,
  score: ScoreResult,
  reason: string,
) {
  const last = await ctx.tdb.scoreSnapshot.findFirst({
    where: { assessmentId },
    orderBy: { createdAt: "desc" },
  });
  const domains = Object.fromEntries(Object.entries(score.domains).map(([k, d]) => [k, d.score]));
  if (
    last &&
    last.global === score.global &&
    JSON.stringify(last.domains) === JSON.stringify(domains)
  )
    return last;
  return ctx.tdb.scoreSnapshot.create({
    data: { organizationId: ctx.org.id, assessmentId, global: score.global, domains, reason },
  });
}

const saveSchema = z.object({
  questionId: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .max(64),
  value: answerValueSchema,
  comment: z.string().trim().max(2000).optional(),
});

export type SaveResult =
  { ok: true; score: ScoreResult; previousGlobal: number | null } | { ok: false; error: string };

/**
 * Sauvegarde d'une réponse (autosave) : révision conservée à chaque changement, score recalculé,
 * plan d'action synchronisé. Refusé si l'audit est validé.
 */
export async function saveAnswer(ctx: AuditCtx, raw: unknown): Promise<SaveResult> {
  assertCan(ctx, "assessment:answer");
  const parsed = saveSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "Réponse invalide." };
  const input = parsed.data;
  const assessment = await getCurrentAssessment(ctx);
  if (assessment.status === "VALIDATED")
    return { ok: false, error: "Cet audit est validé : il n'est plus modifiable." };
  const bundle = await getBundle(assessment.referentialVersionId);
  if (!bundleQuestions(bundle).some((q) => q.id === input.questionId))
    return { ok: false, error: "Question inconnue." };

  const before = toAnswerMap(await loadAnswers(ctx, assessment.id));
  const previousGlobal = scoreFor(bundle, before).global;

  const current = await ctx.tdb.answer.findFirst({
    where: { assessmentId: assessment.id, questionId: input.questionId },
  });
  const comment = input.comment ?? current?.comment ?? null;
  const changed =
    !current || current.value !== input.value || (current.comment ?? null) !== comment;
  if (changed) {
    const answer = current
      ? await ctx.tdb.answer.update({
          where: { id: current.id },
          data: { value: input.value, comment, updatedById: ctx.user.id },
        })
      : await ctx.tdb.answer.create({
          data: {
            organizationId: ctx.org.id,
            assessmentId: assessment.id,
            questionId: input.questionId,
            value: input.value,
            comment,
            updatedById: ctx.user.id,
          },
        });
    await ctx.tdb.answerRevision.create({
      data: {
        organizationId: ctx.org.id,
        answerId: answer.id,
        value: input.value,
        comment,
        authorId: ctx.user.id,
      },
    });
  }

  const answers = { ...before, [input.questionId]: input.value };
  const score = scoreFor(bundle, answers);
  if (changed) {
    await syncActions(ctx, bundle, answers);
    await snapshotIfChanged(ctx, assessment.id, score, "answer");
  }
  return { ok: true, score, previousGlobal };
}

export async function answerHistory(ctx: AuditCtx, questionId: string) {
  assertCan(ctx, "assessment:read");
  const assessment = await getCurrentAssessment(ctx);
  const answer = await ctx.tdb.answer.findFirst({
    where: { assessmentId: assessment.id, questionId },
  });
  if (!answer) return [];
  return ctx.tdb.answerRevision.findMany({
    where: { answerId: answer.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
}

/** Soumission par le client, validation par le consultant (l'audit validé est figé). */
export async function submitAssessment(ctx: AuditCtx) {
  assertCan(ctx, "assessment:answer");
  const a = await getCurrentAssessment(ctx);
  if (a.status !== "DRAFT") return a;
  return ctx.tdb.assessment.update({
    where: { id: a.id },
    data: { status: "SUBMITTED", submittedAt: new Date() },
  });
}

export async function validateAssessment(ctx: AuditCtx) {
  assertCan(ctx, "assessment:validate");
  const a = await getCurrentAssessment(ctx);
  return ctx.tdb.assessment.update({
    where: { id: a.id },
    data: { status: "VALIDATED", validatedAt: new Date(), validatedById: ctx.user.id },
  });
}
