import type { Metadata } from "next";
import { getDiagnostic, getScoringFile, getSector } from "@/content/load";
import { CONSENTS } from "@/config/consents";
import { DiagnosticFlow } from "@/features/diagnostic/diagnostic-flow";

export const metadata: Metadata = {
  title: "Diagnostic gratuit · Kairn",
  description:
    "10 questions, 3 minutes : votre score de conformité et vos trois actions prioritaires.",
};

export default async function DiagnosticPage({
  searchParams,
}: {
  searchParams: Promise<{ secteur?: string; ref?: string }>;
}) {
  const { secteur, ref } = await searchParams;
  const prescriberCode = ref && /^[A-Z0-9]{4,16}$/.test(ref) ? ref : undefined;
  const sector = secteur && getSector(secteur) ? secteur : undefined;
  const { questions } = getDiagnostic();
  const scoring = getScoringFile();
  return (
    <DiagnosticFlow
      questions={questions.map(({ id, domain, text, help }) => ({ id, domain, text, help }))}
      domainLabels={Object.fromEntries(
        Object.entries(scoring.domains).map(([k, v]) => [k, v.label]),
      )}
      levels={scoring.levels.map(({ label, min }) => ({ label, min }))}
      consentTexts={{ report: CONSENTS.diagnosticReport.text, marketing: CONSENTS.marketing.text }}
      sector={sector}
      prescriberCode={prescriberCode}
    />
  );
}
