import type { Metadata } from "next";
import { requireCtx } from "@/server/auth/context";
import { allowed } from "@/server/auth/guard";
import { listActions } from "@/features/actions/service";
import { getAssessmentView } from "@/features/audit/service";
import { PlanBoard } from "@/features/actions/ui/plan-board";
import { getScoringFile } from "@/content/load";
import { Disclaimer } from "@/design-system/components/disclaimer";
import { completeActionAction, moveActionAction, updateActionAction } from "./actions";

export const metadata: Metadata = { title: "Plan d'action" };

export default async function PlanPage() {
  const ctx = await requireCtx("actions:read");
  const [actions, view, members] = await Promise.all([
    listActions(ctx),
    getAssessmentView(ctx),
    ctx.tdb.membership.findMany({ include: { user: { select: { id: true, name: true } } } }),
  ]);
  const scoring = getScoringFile();
  return (
    <>
      <PlanBoard
        initialActions={actions.map((a) => ({
          id: a.id,
          title: a.title,
          description: a.description,
          domain: a.domain,
          criticality: a.criticality,
          effort: a.effort,
          gain: a.gain,
          priority: a.priority,
          status: a.status,
          position: a.position,
          ownerId: a.ownerId,
          dueAt: a.dueAt?.toISOString() ?? null,
        }))}
        members={members.map((m) => ({ id: m.user.id, name: m.user.name }))}
        domains={Object.fromEntries(Object.entries(scoring.domains).map(([k, d]) => [k, d.label]))}
        initialScore={view.score.global}
        canEdit={allowed(ctx, "actions:update")}
        complete={completeActionAction}
        move={moveActionAction}
        update={updateActionAction}
      />
      <div className="mx-auto mt-10 max-w-[1320px]">
        <Disclaimer kind="decisionSupport" />
      </div>
    </>
  );
}
