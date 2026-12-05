"use server";

import { requireCtx } from "@/server/auth/context";
import {
  answerHistory,
  saveAnswer,
  submitAssessment,
  validateAssessment,
} from "@/features/audit/service";
import { ANSWER_LABEL, answerValueSchema } from "@/features/audit/bundle";

export type SaveAnswerResult =
  | {
      ok: true;
      global: number | null;
      previousGlobal: number | null;
      domains: Record<string, number | null>;
      completion: number;
    }
  | { ok: false; error: string };

export async function saveAnswerAction(input: {
  questionId: string;
  value: string;
  comment?: string;
}): Promise<SaveAnswerResult> {
  const ctx = await requireCtx("assessment:answer");
  const res = await saveAnswer(ctx, input);
  if (!res.ok) return res;
  return {
    ok: true,
    global: res.score.global,
    previousGlobal: res.previousGlobal,
    domains: Object.fromEntries(Object.entries(res.score.domains).map(([k, d]) => [k, d.score])),
    completion: res.score.completion,
  };
}

export async function answerHistoryAction(questionId: string) {
  const ctx = await requireCtx("assessment:read");
  const rows = await answerHistory(ctx, questionId);
  return rows.map((r) => {
    const v = answerValueSchema.safeParse(r.value);
    return {
      id: r.id,
      value: v.success ? ANSWER_LABEL[v.data] : r.value,
      comment: r.comment,
      at: r.createdAt.toISOString(),
    };
  });
}

export async function submitAssessmentAction() {
  const ctx = await requireCtx("assessment:answer");
  const a = await submitAssessment(ctx);
  return { status: a.status };
}

export async function validateAssessmentAction() {
  const ctx = await requireCtx("assessment:validate");
  const a = await validateAssessment(ctx);
  return { status: a.status };
}
