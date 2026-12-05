import { Button, Section, Text } from "@react-email/components";
import { EmailLayout, emailStyles } from "@/server/email/templates/layout";

export function InvitationEmail({
  inviter,
  org,
  url,
  role,
}: {
  inviter: string;
  org: string;
  url: string;
  role: string;
}) {
  return (
    <EmailLayout preview={`${inviter} vous invite sur Kairn`}>
      <Text style={emailStyles.h1}>Rejoindre {org} sur Kairn</Text>
      <Text style={emailStyles.p}>
        {inviter} vous invite à rejoindre l&apos;espace de conformité de {org}, en tant que{" "}
        {role.toLowerCase()}. Ce lien est personnel, valable sept jours et ne fonctionne qu&apos;une
        fois.
      </Text>
      <Section style={{ margin: "18px 0" }}>
        <Button href={url} style={emailStyles.button}>
          Accepter l&apos;invitation
        </Button>
      </Section>
      <Text style={{ ...emailStyles.p, fontSize: 13, color: "#5F6576" }}>
        Vous ne connaissez pas {inviter} ? Ignorez simplement cet email.
      </Text>
    </EmailLayout>
  );
}
