import { describe, expect, it } from "vitest";
import { generate } from "otplib";
import { hashPassword, passwordSchema, verifyPassword } from "@/server/auth/password";
import {
  isLocked,
  MAX_FAILED_LOGINS,
  registerFailure,
  registerSuccess,
  type LockState,
} from "@/server/auth/lockout";
import { demoTotpCode, newTotpSecret, secondsUntilFreshCode, verifyTotp } from "@/server/auth/totp";

describe("mots de passe (Argon2id)", () => {
  it("hache et vérifie", async () => {
    const h = await hashPassword("Correct-Horse-42");
    expect(h).toMatch(/^\$argon2id\$/);
    expect(await verifyPassword(h, "Correct-Horse-42")).toBe(true);
    expect(await verifyPassword(h, "mauvais")).toBe(false);
  });
  it("renvoie false sans empreinte (utilisateur inconnu)", async () => {
    expect(await verifyPassword(null, "x")).toBe(false);
  });
  it("impose une politique minimale", () => {
    expect(passwordSchema.safeParse("court1").success).toBe(false);
    expect(passwordSchema.safeParse("toutenlettresmin").success).toBe(false);
    expect(passwordSchema.safeParse("une phrase de passe 2026").success).toBe(true);
  });
});

describe("verrouillage progressif", () => {
  const now = new Date("2026-12-01T10:00:00Z");
  it("verrouille après le seuil, avec durées croissantes", () => {
    let s = registerSuccess();
    for (let i = 0; i < MAX_FAILED_LOGINS - 1; i++) s = registerFailure(s, now);
    expect(isLocked(s, now)).toBe(false);
    s = registerFailure(s, now);
    expect(isLocked(s, now)).toBe(true);
    expect(s.lockedUntil?.getTime()).toBe(now.getTime() + 60_000);
    for (let i = 0; i < MAX_FAILED_LOGINS; i++) s = registerFailure(s, now);
    expect(s.lockedUntil?.getTime()).toBe(now.getTime() + 5 * 60_000);
  });
  it("plafonne à 60 minutes", () => {
    let s: LockState = { failedLogins: MAX_FAILED_LOGINS - 1, lockoutLevel: 9, lockedUntil: null };
    s = registerFailure(s, now);
    expect(s.lockedUntil?.getTime()).toBe(now.getTime() + 60 * 60_000);
  });
  it("se déverrouille après l'échéance", () => {
    expect(isLocked({ lockedUntil: new Date(now.getTime() - 1) }, now)).toBe(false);
  });
});

describe("TOTP", () => {
  it("accepte un code valide et refuse son rejeu", async () => {
    const secret = newTotpSecret();
    const code = await generate({ secret });
    const step = await verifyTotp(secret, code, null);
    expect(step).not.toBeNull();
    expect(await verifyTotp(secret, code, step)).toBeNull();
  });
  it("refuse un code mal formé", async () => {
    expect(await verifyTotp(newTotpSecret(), "12ab56", null)).toBeNull();
  });
});

describe("code TOTP affiché en démonstration", () => {
  const id = (s: string) => s;
  it("n'affiche rien hors mode démo ou pour un autre secret", async () => {
    const other = newTotpSecret();
    expect(await demoTotpCode("DEMO", false, "DEMO", id)).toBeNull();
    expect(await demoTotpCode(other, true, "DEMO", id)).toBeNull();
    expect(await demoTotpCode(null, true, "DEMO", id)).toBeNull();
    expect(
      await demoTotpCode("x", true, "DEMO", () => {
        throw new Error("clé");
      }),
    ).toBeNull();
  });
  it("donne le code courant du secret public de démo", async () => {
    const secret = newTotpSecret();
    const code = await demoTotpCode(secret, true, secret, id);
    expect(code).toMatch(/^\d{6}$/);
    expect(await verifyTotp(secret, code!, null)).not.toBeNull();
  });
});

describe("attente du code suivant (anti-rejeu)", () => {
  it("0 si le pas courant n'a pas servi, sinon le temps restant", () => {
    const now = 1_000_000 * 30_000 + 12_000;
    expect(secondsUntilFreshCode(null, now)).toBe(0);
    expect(secondsUntilFreshCode(999_999, now)).toBe(0);
    expect(secondsUntilFreshCode(1_000_000, now)).toBe(18);
  });
});
