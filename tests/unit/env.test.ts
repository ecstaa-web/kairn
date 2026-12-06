import { describe, expect, it } from "vitest";
import { parseEnv } from "@/config/env";

const base = {
  DATABASE_URL: "postgresql://x",
  ENCRYPTION_KEY: "a".repeat(64),
  SIGNING_SECRET: "s".repeat(32),
};

describe("validation de l'environnement", () => {
  it("accepte une configuration minimale", () => {
    expect(parseEnv(base).STORAGE_DRIVER).toBe("local");
  });
  it("refuse une clé de chiffrement invalide", () => {
    expect(() => parseEnv({ ...base, ENCRYPTION_KEY: "court" })).toThrow(/ENCRYPTION_KEY/);
  });
  it("refuse une clé Stripe live", () => {
    expect(() => parseEnv({ ...base, STRIPE_SECRET_KEY: "sk_live_123" })).toThrow(/test/);
  });
  it("accepte une clé Stripe de test", () => {
    expect(parseEnv({ ...base, STRIPE_SECRET_KEY: "sk_test_123" }).STRIPE_SECRET_KEY).toBe(
      "sk_test_123",
    );
  });
  it("exige SMTP_URL en transport smtp", () => {
    expect(() => parseEnv({ ...base, EMAIL_TRANSPORT: "smtp" })).toThrow(/SMTP_URL/);
  });

  describe("déploiement de démonstration hébergé", () => {
    const hosted = { DATABASE_URL: "postgresql://u:secret@h/db", DEMO_MODE: "true" };
    it("dérive des clés distinctes et stables de l'URL de base, sur demande explicite", () => {
      const a = parseEnv({ ...hosted, DEMO_DERIVE_SECRETS: "true" });
      const b = parseEnv({ ...hosted, DEMO_DERIVE_SECRETS: "true" });
      expect(a.ENCRYPTION_KEY).toMatch(/^[0-9a-f]{64}$/);
      expect(a.SIGNING_SECRET).not.toBe(a.ENCRYPTION_KEY);
      expect(b.ENCRYPTION_KEY).toBe(a.ENCRYPTION_KEY);
      const other = parseEnv({
        ...hosted,
        DATABASE_URL: "postgresql://u:autre@h/db",
        DEMO_DERIVE_SECRETS: "true",
      });
      expect(other.ENCRYPTION_KEY).not.toBe(a.ENCRYPTION_KEY);
    });
    it("ne dérive rien hors mode démo ni sans l'option", () => {
      expect(() =>
        parseEnv({ ...hosted, DEMO_MODE: "false", DEMO_DERIVE_SECRETS: "true" }),
      ).toThrow(/ENCRYPTION_KEY/);
      expect(() => parseEnv(hosted)).toThrow(/ENCRYPTION_KEY/);
    });
    it("garde les clés fournies explicitement", () => {
      expect(
        parseEnv({ ...base, DEMO_MODE: "true", DEMO_DERIVE_SECRETS: "true" }).ENCRYPTION_KEY,
      ).toBe(base.ENCRYPTION_KEY);
    });
    it("prend l'adresse de production Vercel à défaut d'APP_URL", () => {
      expect(parseEnv({ ...base, VERCEL_PROJECT_PRODUCTION_URL: "kairn.vercel.app" }).APP_URL).toBe(
        "https://kairn.vercel.app",
      );
      expect(
        parseEnv({
          ...base,
          APP_URL: "https://x.example",
          VERCEL_PROJECT_PRODUCTION_URL: "kairn.vercel.app",
        }).APP_URL,
      ).toBe("https://x.example");
    });
  });
});
