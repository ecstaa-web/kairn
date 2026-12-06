import { hkdfSync } from "node:crypto";
import { z } from "zod";

const hex64 = z
  .string()
  .regex(/^[0-9a-f]{64}$/i, "doit être une clé hexadécimale de 32 octets (64 caractères)");

const optionalNonEmpty = z
  .string()
  .optional()
  .transform((v) => (v && v.length > 0 ? v : undefined));

export const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    APP_URL: z.url().default("http://localhost:3000"),
    DATABASE_URL: z.string().min(1, "DATABASE_URL est requise"),
    /** Clé de chiffrement des secrets au repos (AES-256-GCM). */
    ENCRYPTION_KEY: hex64,
    /** Clé HMAC pour les liens de partage et jetons signés. */
    SIGNING_SECRET: z.string().min(32, "SIGNING_SECRET doit faire au moins 32 caractères"),
    LOG_LEVEL: z
      .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
      .default("info"),
    STORAGE_DRIVER: z.enum(["local", "s3", "database"]).default("local"),
    STORAGE_LOCAL_DIR: z.string().default("./storage"),
    S3_ENDPOINT: optionalNonEmpty,
    S3_REGION: optionalNonEmpty,
    S3_BUCKET: optionalNonEmpty,
    S3_ACCESS_KEY_ID: optionalNonEmpty,
    S3_SECRET_ACCESS_KEY: optionalNonEmpty,
    EMAIL_TRANSPORT: z.enum(["smtp", "resend", "log"]).default("log"),
    SMTP_URL: optionalNonEmpty,
    RESEND_API_KEY: optionalNonEmpty,
    EMAIL_FROM: z.string().default("Kairn <no-reply@kairn.example>"),
    STRIPE_SECRET_KEY: optionalNonEmpty,
    STRIPE_WEBHOOK_SECRET: optionalNonEmpty,
    CLAMAV_HOST: optionalNonEmpty,
    DEMO_MODE: z
      .enum(["true", "false"])
      .default("false")
      .transform((v) => v === "true"),
  })
  .superRefine((env, ctx) => {
    if (env.STRIPE_SECRET_KEY && !env.STRIPE_SECRET_KEY.startsWith("sk_test_")) {
      ctx.addIssue({
        code: "custom",
        path: ["STRIPE_SECRET_KEY"],
        message: "seules les clés Stripe de test (sk_test_…) sont acceptées",
      });
    }
    if (env.STORAGE_DRIVER === "s3" && !(env.S3_BUCKET && env.S3_REGION)) {
      ctx.addIssue({
        code: "custom",
        path: ["S3_BUCKET"],
        message: "S3_BUCKET et S3_REGION requis",
      });
    }
    if (env.EMAIL_TRANSPORT === "smtp" && !env.SMTP_URL) {
      ctx.addIssue({ code: "custom", path: ["SMTP_URL"], message: "SMTP_URL requise" });
    }
    if (env.EMAIL_TRANSPORT === "resend" && !env.RESEND_API_KEY) {
      ctx.addIssue({ code: "custom", path: ["RESEND_API_KEY"], message: "RESEND_API_KEY requise" });
    }
  });

export type Env = z.infer<typeof envSchema>;

type Source = Record<string, string | undefined>;

/**
 * Complète l'environnement d'un déploiement de démonstration hébergé (D-032).
 * - APP_URL : à défaut, l'adresse de production fournie par Vercel.
 * - ENCRYPTION_KEY / SIGNING_SECRET : à défaut, et seulement si DEMO_MODE=true et
 *   DEMO_DERIVE_SECRETS=true, dérivées par HKDF-SHA256 de l'URL de base (secrète, injectée
 *   par l'hébergeur). Aucune clé ne transite ainsi hors de la plateforme. Interdit hors démo :
 *   une production réelle doit fournir des clés indépendantes de la base.
 */
export function completeHostedEnv(source: Source): Source {
  const out = { ...source };
  if (!out.APP_URL && out.VERCEL_PROJECT_PRODUCTION_URL)
    out.APP_URL = `https://${out.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (out.DEMO_DERIVE_SECRETS === "true" && out.DEMO_MODE === "true" && out.DATABASE_URL) {
    const derive = (label: string) =>
      Buffer.from(hkdfSync("sha256", out.DATABASE_URL!, "kairn-demo", label, 32)).toString("hex");
    out.ENCRYPTION_KEY ||= derive("encryption-key");
    out.SIGNING_SECRET ||= derive("signing-secret");
  }
  return out;
}

export function parseEnv(source: Source): Env {
  const result = envSchema.safeParse(completeHostedEnv(source));
  if (!result.success) {
    const details = result.error.issues
      .map((i) => `  - ${i.path.join(".") || "(racine)"} : ${i.message}`)
      .join("\n");
    throw new Error(`Configuration invalide :\n${details}`);
  }
  return result.data;
}

let cached: Env | undefined;

/** Environnement validé (mis en cache). Lève une erreur explicite au premier accès si invalide. */
export function env(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}
