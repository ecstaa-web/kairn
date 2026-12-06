import { Button, Section, Text } from "@react-email/components";
import { EmailLayout, emailStyles } from "@/server/email/templates/layout";
import type { DiagnosticResult } from "@/features/diagnostic/evaluate";

export function DiagnosticResultEmail({
  result,
  domainLabels,
  ctaUrl,
  unsubscribeUrl,
}: {
  result: DiagnosticResult;
  domainLabels: Record<string, string>;
  ctaUrl: string;
  unsubscribeUrl?: string;
}) {
  return (
    <EmailLayout
      preview={`Votre score de conformité : ${result.global} sur 100`}
      unsubscribeUrl={unsubscribeUrl}
    >
      <Text style={emailStyles.h1}>Votre score : {result.global} sur 100</Text>
      <Text style={emailStyles.p}>
        Merci d&apos;avoir fait le diagnostic Kairn. Voici le détail par domaine et vos trois
        actions prioritaires.
      </Text>
      <Section style={{ margin: "8px 0 18px" }}>
        {result.domains.map((d) => (
          <Text key={d.key} style={{ ...emailStyles.p, margin: "0 0 6px" }}>
            {domainLabels[d.key] ?? d.key} :{" "}
            <strong>{d.score === null ? "non évalué" : `${d.score} / 100`}</strong>
          </Text>
        ))}
      </Section>
      <Text style={{ ...emailStyles.p, fontWeight: 600 }}>Vos trois actions prioritaires</Text>
      {result.actions.map((a, i) => (
        <Text key={a.questionId} style={emailStyles.p}>
          {i + 1}. {a.text} {a.gain > 0 ? `(jusqu'à +${a.gain} pts)` : ""}
        </Text>
      ))}
      <Section style={{ margin: "22px 0 8px" }}>
        <Button href={ctaUrl} style={emailStyles.button}>
          Lancer l&apos;audit complet
        </Button>
      </Section>
      <Text style={{ ...emailStyles.p, fontSize: 13, color: "#5F6576" }}>
        Ce diagnostic rapide est indicatif. Les contenus réglementaires sont des brouillons à
        valider par un professionnel.
      </Text>
    </EmailLayout>
  );
}
