import { generate, generateSecret, generateURI, verify } from "otplib";
import QRCode from "qrcode";
import { company } from "@/config/company";

export function newTotpSecret(): string {
  return generateSecret();
}

export function totpUri(secret: string, label: string): string {
  return generateURI({ issuer: company.productName, label, secret });
}

export function totpQrDataUrl(uri: string): Promise<string> {
  return QRCode.toDataURL(uri, {
    margin: 1,
    width: 220,
    color: { dark: "#07080C", light: "#FFFFFF" },
  });
}

/**
 * Vérifie un code TOTP (tolérance ±1 pas de 30 s) avec protection anti-rejeu :
 * un pas de temps déjà utilisé est refusé. Renvoie le pas accepté, ou null.
 */
export async function verifyTotp(
  secret: string,
  code: string,
  lastStep: number | null,
): Promise<number | null> {
  const token = code.replace(/\s/g, "");
  if (!/^\d{6}$/.test(token)) return null;
  const result = await verify({
    secret,
    token,
    epochTolerance: 30,
    ...(lastStep !== null ? { afterTimeStep: lastStep } : {}),
  });
  return result.valid && "timeStep" in result ? result.timeStep : null;
}

/**
 * Mode démonstration uniquement : code TOTP courant d'un compte fictif dont le secret est le
 * secret public de démo. Renvoie null pour tout autre compte ou hors mode démo.
 */
export async function demoTotpCode(
  secretEnc: string | null,
  demoMode: boolean,
  demoSecret: string,
  decryptFn: (payload: string) => string,
): Promise<string | null> {
  if (!demoMode || !secretEnc) return null;
  let secret: string;
  try {
    secret = decryptFn(secretEnc);
  } catch {
    return null;
  }
  if (secret !== demoSecret) return null;
  return generate({ secret });
}

/** Secondes avant le prochain code si celui du pas courant a déjà servi (anti-rejeu), sinon 0. */
export function secondsUntilFreshCode(lastStep: number | null, now = Date.now()): number {
  const step = Math.floor(now / 30_000);
  return lastStep !== null && lastStep >= step ? 30 - (Math.floor(now / 1000) % 30) : 0;
}
