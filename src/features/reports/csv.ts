import "server-only";
import { toCsv } from "@/lib/csv";
import { assertCan } from "@/server/auth/guard";
import { audit } from "@/server/audit-log";
import type { Ctx } from "@/server/auth/context";
import { getScoringFile } from "@/content/load";
import { getAssessmentView } from "@/features/audit/service";
import { ANSWER_LABEL } from "@/features/audit/bundle";

type CsvCtx = Pick<Ctx, "tdb" | "role" | "user" | "org">;
const STATUS: Record<string, string> = {
  TODO: "À faire",
  IN_PROGRESS: "En cours",
  BLOCKED: "Bloquée",
  DONE: "Terminée",
};
const day = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");

export async function exportCsv(ctx: CsvCtx, kind: "plan" | "reponses"): Promise<string> {
  assertCan(ctx, "reports:generate");
  const domains = getScoringFile().domains;
  await audit({
    action: "export.csv",
    organizationId: ctx.org.id,
    actorId: ctx.user.id,
    metadata: { kind },
  });
  if (kind === "plan") {
    const [actions, members] = await Promise.all([
      ctx.tdb.action.findMany({ orderBy: { priority: "desc" } }),
      ctx.tdb.membership.findMany({ include: { user: { select: { id: true, name: true } } } }),
    ]);
    const owners = new Map(members.map((m) => [m.user.id, m.user.name]));
    return toCsv(
      [
        "Action",
        "Domaine",
        "Criticité",
        "Effort",
        "Gain estimé (points)",
        "Priorité",
        "Statut",
        "Responsable",
        "Échéance",
        "Terminée le",
      ],
      actions.map((a) => [
        a.title,
        domains[a.domain]?.label ?? a.domain,
        a.criticality,
        a.effort,
        a.gain,
        a.priority.toFixed(1).replace(".", ","),
        STATUS[a.status],
        a.ownerId ? (owners.get(a.ownerId) ?? "") : "",
        day(a.dueAt),
        day(a.completedAt),
      ]),
    );
  }
  const view = await getAssessmentView(ctx);
  return toCsv(
    [
      "Identifiant",
      "Domaine",
      "Thème",
      "Question",
      "Criticité",
      "Réponse",
      "Commentaire",
      "Preuves",
      "Mise à jour",
    ],
    view.questions.map((q) => {
      const a = view.answers[q.id];
      const d = view.details[q.id];
      return [
        q.id,
        domains[q.domain]?.label ?? q.domain,
        q.theme,
        q.text,
        q.criticality,
        a ? ANSWER_LABEL[a] : "",
        d?.comment ?? "",
        d?.evidences ?? 0,
        d ? d.updatedAt.toISOString().slice(0, 16).replace("T", " ") : "",
      ];
    }),
  );
}
