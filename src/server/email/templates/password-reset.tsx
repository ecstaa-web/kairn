import { Button, Section, Text } from "@react-email/components";
import { EmailLayout, emailStyles } from "@/server/email/templates/layout";

export function PasswordResetEmail({ name, url }: { name: string; url: string }) {
  return (
    <EmailLayout preview="Réinitialiser votre mot de passe Kairn">
      <Text style={emailStyles.h1}>Réinitialiser votre mot de passe</Text>
      <Text style={emailStyles.p}>
        Bonjour {name}, vous avez demandé à réinitialiser votre mot de passe. Ce lien est valable
        une heure et ne fonctionne qu&apos;une fois.
      </Text>
      <Section style={{ margin: "18px 0" }}>
        <Button href={url} style={emailStyles.button}>
          Choisir un nouveau mot de passe
        </Button>
      </Section>
      <Text style={{ ...emailStyles.p, fontSize: 13, color: "#5F6576" }}>
        Si vous n&apos;êtes pas à l&apos;origine de cette demande, ignorez cet email : votre mot de
        passe reste inchangé.
      </Text>
    </EmailLayout>
  );
}
