import type { Metadata } from "next";
import { requireCtx } from "@/server/auth/context";
import { allowed } from "@/server/auth/guard";
import { getAssessmentView } from "@/features/audit/service";
import { buildScenes } from "@/features/audit/bundle";
import { AuditWorkspace } from "@/features/audit/ui/audit-workspace";
import { getScoringFile } from "@/content/load";
import { Disclaimer } from "@/design-system/components/disclaimer";
import { answerHistoryAction, saveAnswerAction } from "./actions";

export const metadata: Metadata = { title: "Audit" };

const STATUS_LABEL = {
  DRAFT: "En cours",
  SUBMITTED: "Soumis au consultant",
  VALIDATED: "Validé",
} as const;

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const ctx = await requireCtx("assessment:read");
  const [{ mode }, view] = await Promise.all([searchParams, getAssessmentView(ctx)]);
  const scoring = getScoringFile();
  return (
    <>
      <AuditWorkspace
        questions={view.questions}
        scenes={buildScenes(view.questions)}
        domains={view.bundle.domains.map((d) => ({
          key: d.domain,
          label: scoring.domains[d.domain]?.label ?? d.title,
          short: scoring.domains[d.domain]?.short ?? d.title,
          indicative: d.indicative,
        }))}
        initialAnswers={view.answers}
        initialComments={Object.fromEntries(
          Object.entries(view.details).flatMap(([k, d]) => (d.comment ? [[k, d.comment]] : [])),
        )}
        initialScore={{
          global: view.score.global,
          completion: view.score.completion,
          domains: Object.fromEntries(
            Object.entries(view.score.domains).map(([k, d]) => [k, d.score]),
          ),
        }}
        readOnly={view.assessment.status === "VALIDATED" || !allowed(ctx, "assessment:answer")}
        statusLabel={`${STATUS_LABEL[view.assessment.status]} · référentiel ${view.bundle.version}`}
        initialMode={mode === "liste" ? "list" : "scenes"}
        save={saveAnswerAction}
        history={answerHistoryAction}
      />
      <div className="mx-auto mt-10 flex max-w-[1240px] flex-col gap-1">
        <Disclaimer kind="regulatoryDraft" />
        <Disclaimer kind="decisionSupport" />
      </div>
    </>
  );
}
