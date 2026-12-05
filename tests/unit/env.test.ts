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
});
