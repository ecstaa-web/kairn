import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import { env } from "@/config/env";

const ALGO = "aes-256-gcm";
const VERSION = "v1";

function key(): Buffer {
  return Buffer.from(env().ENCRYPTION_KEY, "hex");
}

/** Chiffre une chaîne (AES-256-GCM). Format : v1.iv.tag.ciphertext (base64url). */
export function encrypt(plaintext: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGO, key(), iv);
  const ct = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [
    VERSION,
    iv.toString("base64url"),
    tag.toString("base64url"),
    ct.toString("base64url"),
  ].join(".");
}

export function decrypt(payload: string): string {
  const [version, iv, tag, ct] = payload.split(".");
  if (version !== VERSION || !iv || !tag || !ct) throw new Error("Charge chiffrée invalide");
  const decipher = createDecipheriv(ALGO, key(), Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(ct, "base64url")), decipher.final()]).toString(
    "utf8",
  );
}

export function sha256(input: string | Buffer): string {
  return createHash("sha256").update(input).digest("hex");
}

/** Jeton aléatoire de 256 bits, encodé base64url. */
export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

export function hmac(value: string): string {
  return createHmac("sha256", env().SIGNING_SECRET).update(value).digest("base64url");
}

export function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

/** Jeton signé « valeur.signature » ; la valeur est aléatoire, la signature empêche la falsification. */
export function signedToken(): { token: string; tokenHash: string } {
  const raw = randomToken();
  const token = `${raw}.${hmac(raw)}`;
  return { token, tokenHash: sha256(token) };
}

export function verifySignedToken(token: string): string | null {
  const [raw, sig] = token.split(".");
  if (!raw || !sig || !safeEqual(hmac(raw), sig)) return null;
  return sha256(token);
}

/** Hachage d'adresse IP (pseudonymisation) pour journaux et limitation de débit. */
export function hashIp(ip: string | null | undefined): string | null {
  return ip ? hmac(`ip:${ip}`).slice(0, 32) : null;
}
