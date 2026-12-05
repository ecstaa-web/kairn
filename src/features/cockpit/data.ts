import "server-only";
import { getRegulatoryCalendar, getScoringFile } from "@/content/load";
import { getAssessmentView } from "@/features/audit/service";
import type { Ctx } from "@/server/auth/context";

export function levelFor(score: number | null) {
  const levels = [...getScoringFile().levels].sort((a, b) => a.min - b.min);
  if (score === null) return { current: null, next: levels[0] ?? null };
  const current = [...levels].reverse().find((l) => score >= l.min) ?? null;
  const next = levels.find((l) => l.min > score) ?? null;
  return { current, next };
}

/** Données du cockpit, toutes lues via le client restreint à l'organisation. */
export async function getCockpit(ctx: Ctx) {
  const view = await getAssessmentView(ctx);
  const scoring = getScoringFile();
  const [snapshots, actions, doneThisMonth] = await Promise.all([
    ctx.tdb.scoreSnapshot.findMany({
      where: { assessmentId: view.assessment.id },
      orderBy: { createdAt: "asc" },
      take: 120,
    }),
    ctx.tdb.action.findMany({ where: { status: { not: "DONE" } }, orderBy: { priority: "desc" } }),
    ctx.tdb.action.count({
      where: { status: "DONE", completedAt: { gte: new Date(Date.now() - 30 * 86_400_000) } },
    }),
  ]);

  const now = Date.now();
  const horizon = now + 400 * 86_400_000;
  const regulatory = getRegulatoryCalendar()
    .filter((e) => e.date && e.date.getTime() > now && e.date.getTime() < horizon)
    .filter(
      (e) =>
        e.appliesTo?.maxHeadcount === undefined || ctx.org.headcount <= e.appliesTo.maxHeadcount,
    )
    .map((e) => ({
      key: e.key,
      title: e.title,
      date: e.date!,
      status: e.status,
      source: e.source,
      kind: "regulatory" as const,
    }));
  const due = actions
    .filter((a) => a.dueAt && a.dueAt.getTime() < now + 45 * 86_400_000)
    .map((a) => ({
      key: a.id,
      title: a.title,
      date: a.dueAt!,
      status: a.dueAt!.getTime() < now ? "late" : "planned",
      source: null,
      kind: "action" as const,
    }));

  // Progression mesurée depuis un instantané d'au moins un jour (le tout premier, saisi sur quelques réponses, serait trompeur s'il date d'aujourd'hui).
  const base =
    snapshots.find((s) => s.global !== null && Date.now() - s.createdAt.getTime() >= 86_400_000) ??
    null;
  const first = base?.global ?? null;
  const last = view.score.global;
  return {
    ...view,
    scoring,
    level: levelFor(last),
    history: snapshots.map((s) => ({ at: s.createdAt.toISOString(), score: s.global })),
    progressSinceStart: first !== null && last !== null ? last - first : null,
    sinceDate: base?.createdAt ?? null,
    topActions: actions.slice(0, 3),
    openActions: actions.length,
    blocked: actions.filter((a) => a.status === "BLOCKED").length,
    doneThisMonth,
    deadlines: [...regulatory, ...due]
      .sort((a, b) => a.date.getTime() - b.date.getTime())
      .slice(0, 5),
  };
}
