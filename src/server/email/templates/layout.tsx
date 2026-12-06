import type { ReactNode } from "react";
import {
  Body,
  Container,
  Head,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import { company, legalNotices } from "@/config/company";

/** Gabarit commun des emails : clair (les clients mail gèrent mal le sombre), sobre, en français. */
export function EmailLayout({
  preview,
  children,
  unsubscribeUrl,
}: {
  preview: string;
  children: ReactNode;
  unsubscribeUrl?: string;
}) {
  return (
    <Html lang="fr">
      <Head />
      <Preview>{preview}</Preview>
      <Body
        style={{
          background: "#F6F7FB",
          fontFamily: "-apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
          color: "#0B0C12",
          margin: 0,
        }}
      >
        <Container style={{ maxWidth: 560, margin: "0 auto", padding: "32px 20px" }}>
          <Text
            style={{ fontSize: 18, fontWeight: 700, letterSpacing: "-0.02em", margin: "0 0 24px" }}
          >
            {company.productName}
          </Text>
          <Section style={{ background: "#FFFFFF", borderRadius: 16, padding: "28px 28px 20px" }}>
            {children}
          </Section>
          <Hr style={{ borderColor: "#DADCE5", margin: "28px 0 16px" }} />
          <Text style={{ fontSize: 12, color: "#5F6576", lineHeight: "18px", margin: 0 }}>
            {company.legalName} (société fictive), {company.address}. {legalNotices.decisionSupport}
            {unsubscribeUrl ? (
              <>
                {" "}
                <Link href={unsubscribeUrl} style={{ color: "#4F46E5" }}>
                  Se désinscrire
                </Link>
                .
              </>
            ) : null}
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export const emailStyles = {
  h1: {
    fontSize: 24,
    lineHeight: "30px",
    fontWeight: 700,
    letterSpacing: "-0.02em",
    margin: "0 0 12px",
  },
  p: { fontSize: 15, lineHeight: "24px", margin: "0 0 14px", color: "#2A2E3A" },
  button: {
    background: "#4F46E5",
    color: "#FFFFFF",
    borderRadius: 10,
    padding: "12px 20px",
    fontWeight: 600,
    fontSize: 15,
    textDecoration: "none",
    display: "inline-block",
  },
} as const;
