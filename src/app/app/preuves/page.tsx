import type { Metadata } from "next";
import { requireCtx } from "@/server/auth/context";
import { allowed } from "@/server/auth/guard";
import { listEvidence } from "@/features/evidence/service";
import { getAssessmentView } from "@/features/audit/service";
import { EvidenceVault } from "@/features/evidence/ui/evidence-vault";
import { ALLOWED_TYPES } from "@/server/security/file-type";
import { deleteEvidenceAction } from "./actions";
import { getT } from "@/i18n/server";

export const metadata: Metadata = { title: "Preuves" };

const MIME_LABEL = Object.fromEntries(Object.values(ALLOWED_TYPES).map((t) => [t.mime, t.label]));

export default async function EvidencePage() {
  const ctx = await requireCtx("evidence:read");
  const [items, view] = await Promise.all([listEvidence(ctx), getAssessmentView(ctx)]);
  const byId = new Map(view.questions.map((q) => [q.id, q]));
  const short = (t: string) => (t.length > 70 ? `${t.slice(0, 68)}…` : t);
  return (
    <div className="mx-auto max-w-[1240px]">
      <header className="mb-8">
        <h1 className="text-h1">{(await getT()).app.nav.evidence}.</h1>
        <p className="text-lead mt-2">
          Le coffre où chaque mesure trouve sa justification, prête pour un contrôle, un client ou
          un assureur.
        </p>
      </header>
      <EvidenceVault
        items={items.map((e) => ({
          id: e.id,
          title: e.title,
          fileName: e.fileName,
          sizeBytes: e.sizeBytes,
          mimeLabel: MIME_LABEL[e.mimeType] ?? e.mimeType,
          scanStatus: e.scanStatus,
          validUntil: e.validUntil?.toISOString() ?? null,
          createdAt: e.createdAt.toISOString(),
          links: [
            ...e.answers.map((a) =>
              short(byId.get(a.answer.questionId)?.text ?? a.answer.questionId),
            ),
            ...e.actions.map((a) => short(a.action.title)),
          ],
        }))}
        questions={view.questions
          .filter((q) => view.answers[q.id])
          .map((q) => ({ id: q.id, label: short(q.text) }))}
        canUpload={allowed(ctx, "evidence:upload")}
        canDelete={allowed(ctx, "evidence:delete")}
        remove={deleteEvidenceAction}
      />
    </div>
  );
}
