import "server-only";
import { getSession } from "@/server/auth/session";
import { mfaRequirement } from "@/server/auth/authenticate";
import { getCtx, type Ctx } from "@/server/auth/context";

/** Contexte pour un route handler : null (→ 401) au lieu d'une redirection si non authentifié. */
export async function routeCtx(): Promise<Ctx | null> {
  const session = await getSession();
  if (!session) return null;
  const mfa = mfaRequirement(session.user);
  if (mfa === "enroll" || (mfa === "verify" && !session.mfaVerifiedAt)) return null;
  return getCtx();
}

/** Défense CSRF en plus de SameSite=Lax : une requête d'écriture doit venir de la même origine. */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return (
      new URL(origin).host === new URL(request.url).host ||
      new URL(origin).host === request.headers.get("host")
    );
  } catch {
    return false;
  }
}
