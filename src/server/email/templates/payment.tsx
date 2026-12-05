import { Button, Section, Text } from "@react-email/components";
import { EmailLayout, emailStyles } from "@/server/email/templates/layout";

const COPY = {
  1: {
    preview: "Le paiement de votre abonnement Kairn n'est pas passé",
    title: "Le paiement n'est pas passé",
    body: "Le prélèvement de votre abonnement a échoué, souvent à cause d'une carte expirée ou d'un plafond atteint. Rien ne change pour l'instant : mettez simplement à jour votre moyen de paiement.",
  },
  2: {
    preview: "Rappel : votre moyen de paiement est à mettre à jour",
    title: "Petit rappel",
    body: "Votre abonnement est toujours en attente de paiement. Votre espace reste pleinement accessible ; une mise à jour du moyen de paiement suffit à régulariser.",
  },
  3: {
    preview: "Dernier rappel avant le passage en lecture seule",
    title: "Dernier rappel",
    body: "Sans régularisation dans les sept prochains jours, votre espace passera en lecture seule : vos données, preuves et rapports resteront consultables et exportables, mais plus modifiables.",
  },
} as const;

export function PaymentEmail({ step, org, url }: { step: 1 | 2 | 3; org: string; url: string }) {
  const c = COPY[step];
  return (
    <EmailLayout preview={c.preview}>
      <Text style={emailStyles.h1}>{c.title}</Text>
      <Text style={emailStyles.p}>
        Bonjour, ce message concerne l&apos;abonnement Kairn de {org}. {c.body}
      </Text>
      <Section style={{ margin: "18px 0" }}>
        <Button href={url} style={emailStyles.button}>
          Mettre à jour le paiement
        </Button>
      </Section>
      <Text style={{ ...emailStyles.p, fontSize: 13, color: "#5F6576" }}>
        Une question ? Répondez simplement à cet email.
      </Text>
    </EmailLayout>
  );
}

export function SuspendedEmail({ org, url }: { org: string; url: string }) {
  return (
    <EmailLayout preview="Votre espace Kairn est en lecture seule">
      <Text style={emailStyles.h1}>Votre espace est en lecture seule</Text>
      <Text style={emailStyles.p}>
        Faute de paiement, l&apos;espace de {org} est passé en lecture seule. Rien n&apos;est
        supprimé : vos réponses, preuves et rapports restent consultables et exportables. Dès le
        paiement régularisé, tout redevient modifiable automatiquement.
      </Text>
      <Section style={{ margin: "18px 0" }}>
        <Button href={url} style={emailStyles.button}>
          Régulariser
        </Button>
      </Section>
    </EmailLayout>
  );
}
