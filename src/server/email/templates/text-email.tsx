import { Text } from "@react-email/components";
import { EmailLayout, emailStyles } from "@/server/email/templates/layout";

/** Email de texte simple (modèles éditables) : un paragraphe par bloc séparé d'une ligne vide. */
export function TextEmail({
  preview,
  body,
  unsubscribeUrl,
}: {
  preview: string;
  body: string;
  unsubscribeUrl?: string;
}) {
  return (
    <EmailLayout preview={preview} unsubscribeUrl={unsubscribeUrl}>
      {body.split(/\n{2,}/).map((block, i) => (
        <Text key={i} style={emailStyles.p}>
          {block.split("\n").map((line, j, all) => (
            <span key={j}>
              {line}
              {j < all.length - 1 ? <br /> : null}
            </span>
          ))}
        </Text>
      ))}
    </EmailLayout>
  );
}
