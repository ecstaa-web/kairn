import { hash, verify } from "@node-rs/argon2";
import { z } from "zod";

// Paramètres Argon2id recommandés par l'OWASP (m=19 Mio, t=2, p=1).
const OPTIONS = { memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;

/** Empreinte factice : sert à garder un temps de réponse constant quand l'email est inconnu. */
let dummyHash: string | undefined;

export const passwordSchema = z
  .string()
  .min(12, "12 caractères minimum")
  .max(128, "128 caractères maximum")
  .refine((v) => /[a-zA-Z]/.test(v) && /[^a-zA-Z]/.test(v), {
    message: "Mélangez lettres et chiffres ou symboles",
  });

export function hashPassword(password: string): Promise<string> {
  return hash(password, OPTIONS);
}

export async function verifyPassword(
  passwordHash: string | null,
  password: string,
): Promise<boolean> {
  if (!passwordHash) {
    dummyHash ??= await hash("kairn-dummy-password", OPTIONS);
    await verify(dummyHash, password).catch(() => false);
    return false;
  }
  return verify(passwordHash, password).catch(() => false);
}
