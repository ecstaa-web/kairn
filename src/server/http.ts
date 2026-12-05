import "server-only";
import { headers } from "next/headers";
import { hashIp } from "@/server/security/crypto";

/**
 * Adresse IP du client, hachée (jamais stockée en clair). Derrière le proxy de l'hébergeur,
 * le premier élément de X-Forwarded-For est l'IP d'origine (le proxy doit écraser cet en-tête)..
 */
export async function clientIpHash(): Promise<string | null> {
  const h = await headers();
  const fwd = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return hashIp(fwd || h.get("x-real-ip") || null);
}
