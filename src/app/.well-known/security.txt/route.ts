import { company } from "@/config/company";
import { env } from "@/config/env";

/** RFC 9116. L'expiration est recalculée à chaque requête (un an glissant). */
export function GET() {
  const expires = new Date(Date.now() + 365 * 24 * 3600_000).toISOString();
  const body = [
    `Contact: mailto:${company.emails.security}`,
    `Expires: ${expires}`,
    "Preferred-Languages: fr, en",
    `Policy: ${env().APP_URL}/securite`,
    `Canonical: ${env().APP_URL}/.well-known/security.txt`,
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
