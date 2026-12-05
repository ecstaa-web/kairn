import pino from "pino";

/**
 * Journal JSON. Les champs sensibles sont masqués : aucun secret ni donnée personnelle
 * superflue ne doit atteindre les journaux.
 */
export const logger = pino({
  level: process.env.LOG_LEVEL ?? "info",
  base: { service: "kairn" },
  redact: {
    paths: [
      "password",
      "*.password",
      "passwordHash",
      "*.passwordHash",
      "token",
      "*.token",
      "totp",
      "*.totp",
      "secret",
      "*.secret",
      "email",
      "*.email",
      "authorization",
      "headers.cookie",
      "headers.authorization",
      "req.headers.cookie",
    ],
    censor: "[masqué]",
  },
  timestamp: pino.stdTimeFunctions.isoTime,
});
