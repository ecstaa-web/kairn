import "server-only";
import { z } from "zod";
import { assertCan } from "@/server/auth/guard";
import type { Ctx } from "@/server/auth/context";
import { getCurrentAssessment, saveAnswer } from "@/features/audit/service";
import type { ScoreResult } from "@/features/scoring/engine";
import type { ActionStatus } from "@/generated/prisma/client";

type ActionCtx = Pick<Ctx, "tdb" | "role" | "user" | "org">;

/** Résultat d'une opération sur une action : le score n'est présent que s'il a pu changer. */
export type ActionResult =
  | { ok: true; score: ScoreResult | null; previousGlobal: number | null }
  | { ok: false; error: string };

export const ACTION_STATUSES = [
  "TODO",
  "IN_PROGRESS",
  "BLOCKED",
  "DONE",
] as const satisfies readonly ActionStatus[];
export const STATUS_LABEL: Record<ActionStatus, string> = {
  TODO: "À faire",
  IN_PROGRESS: "En cours",
  BLOCKED: "Bloquée",
  DONE: "Terminée",
};

export async function listActions(ctx: ActionCtx) {
  assertCan(ctx, "actions:read");
  return ctx.tdb.action.findMany({
    orderBy: [{ status: "asc" }, { position: "asc" }, { priority: "desc" }],
    include: { _count: { select: { evidences: true } } },
  });
}
export type ActionRow = Awaited<ReturnType<typeof listActions>>[number];

async function logActivity(
  ctx: ActionCtx,
  kind: string,
  summary: string,
  data: Record<string, unknown> = {},
) {
  await ctx.tdb.activity.create({
    data: { organizationId: ctx.org.id, actorId: ctx.user.id, kind, summary, data: data as object },
  });
}

/**
 * Terminer une action : la réponse liée passe à « oui », ce qui recalcule le score
 * (le gain s'affiche en direct côté client).
 */
export async function completeAction(ctx: ActionCtx, id: string): Promise<ActionResult> {
  assertCan(ctx, "actions:update");
  const action = await ctx.tdb.action.findFirst({ where: { id } });
  if (!action) return { ok: false, error: "Action introuvable." };
  if (action.questionId) {
    const res = await saveAnswer(ctx, { questionId: action.questionId, value: "yes" });
    if (!res.ok) return res;
    await logActivity(ctx, "action.completed", `Action terminée : ${action.title}`, {
      actionId: id,
      gain: (res.score.global ?? 0) - (res.previousGlobal ?? 0),
    });
    return res;
  }
  await ctx.tdb.action.update({ where: { id }, data: { status: "DONE", completedAt: new Date() } });
  await logActivity(ctx, "action.completed", `Action terminée : ${action.title}`, { actionId: id });
  return { ok: true, score: null, previousGlobal: null };
}

/** Rouvrir une action terminée : la réponse revient à sa dernière valeur avant « oui ». */
async function reopen(ctx: ActionCtx, questionId: string) {
  const assessment = await getCurrentAssessment(ctx);
  const answer = await ctx.tdb.answer.findFirst({
    where: { assessmentId: assessment.id, questionId },
  });
  const previous = answer
    ? await ctx.tdb.answerRevision.findFirst({
        where: { answerId: answer.id, value: { not: "yes" } },
        orderBy: { createdAt: "desc" },
      })
    : null;
  return saveAnswer(ctx, { questionId, value: previous?.value ?? "partial" });
}

const moveSchema = z.object({
  id: z.string().min(1).max(40),
  status: z.enum(ACTION_STATUSES),
  position: z.number().finite().optional(),
});

/** Déplacement (kanban) : changement de statut et/ou de position. */
export async function moveAction(ctx: ActionCtx, raw: unknown): Promise<ActionResult> {
  assertCan(ctx, "actions:update");
  const input = moveSchema.parse(raw);
  const action = await ctx.tdb.action.findFirst({ where: { id: input.id } });
  if (!action) return { ok: false, error: "Action introuvable." };
  if (input.status === "DONE" && action.status !== "DONE") {
    const res = await completeAction(ctx, action.id);
    if (input.position !== undefined)
      await ctx.tdb.action.update({ where: { id: action.id }, data: { position: input.position } });
    return res;
  }
  let res: ActionResult = { ok: true, score: null, previousGlobal: null };
  if (action.status === "DONE" && input.status !== "DONE" && action.questionId)
    res = await reopen(ctx, action.questionId);
  await ctx.tdb.action.update({
    where: { id: action.id },
    data: {
      status: input.status,
      position: input.position ?? action.position,
      ...(input.status !== "DONE" ? { completedAt: null } : {}),
    },
  });
  return res;
}

const updateSchema = z.object({
  id: z.string().min(1).max(40),
  ownerId: z.string().max(40).nullable().optional(),
  dueAt: z.iso.date().nullable().optional(),
});

export async function updateAction(ctx: ActionCtx, raw: unknown) {
  assertCan(ctx, "actions:update");
  const input = updateSchema.parse(raw);
  if (input.ownerId) {
    // Le responsable doit appartenir à l'organisation.
    const member = await ctx.tdb.membership.findFirst({ where: { userId: input.ownerId } });
    if (!member) return { ok: false as const, error: "Responsable inconnu." };
  }
  const res = await ctx.tdb.action.updateMany({
    where: { id: input.id },
    data: {
      ...(input.ownerId !== undefined ? { ownerId: input.ownerId } : {}),
      ...(input.dueAt !== undefined
        ? { dueAt: input.dueAt ? new Date(`${input.dueAt}T12:00:00Z`) : null }
        : {}),
    },
  });
  return res.count === 1
    ? { ok: true as const }
    : { ok: false as const, error: "Action introuvable." };
}

/** Validation par le consultant d'une action terminée (preuve vérifiée). */
export async function validateAction(ctx: ActionCtx, id: string) {
  assertCan(ctx, "actions:validate");
  const res = await ctx.tdb.action.updateMany({
    where: { id, status: "DONE" },
    data: { validatedAt: new Date(), validatedById: ctx.user.id },
  });
  return res.count === 1;
}
