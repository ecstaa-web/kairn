import type { Metadata } from "next";
import { getDiagnostic, getScoringFile, getSector } from "@/content/load";
import { CONSENTS } from "@/config/consents";
import { DiagnosticFlow } from "@/features/diagnostic/diagnostic-flow";
import { getLocale, getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t.diagnostic.metaTitle, description: t.diagnostic.metaDescription };
}

export default async function DiagnosticPage({
  searchParams,
}: {
  searchParams: Promise<{ secteur?: string; ref?: string }>;
}) {
  const { secteur, ref } = await searchParams;
  const locale = await getLocale();
  const t = await getT();
  const prescriberCode = ref && /^[A-Z0-9]{4,16}$/.test(ref) ? ref : undefined;
  const sector = secteur && getSector(secteur) ? secteur : undefined;
  const { questions } = getDiagnostic(locale);
  const scoring = getScoringFile();
  return (
    <DiagnosticFlow
      questions={questions.map(({ id, domain, text, help }) => ({ id, domain, text, help }))}
      domainLabels={Object.fromEntries(
        Object.entries(scoring.domains).map(([k, v]) => [
          k,
          (t.home.domains as Record<string, string>)[k] ?? v.label,
        ]),
      )}
      levels={scoring.levels.map(({ key, label, min }) => ({ key, label, min }))}
      consentTexts={{ report: CONSENTS.diagnosticReport.text, marketing: CONSENTS.marketing.text }}
      sector={sector}
      prescriberCode={prescriberCode}
    />
  );
}
