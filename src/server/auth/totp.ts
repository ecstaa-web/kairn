import { generateSecret, generateURI, verify } from "otplib";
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
