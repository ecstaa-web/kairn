import "server-only";
import { db } from "@/server/db";
import { audit } from "@/server/audit-log";
import { verifyPassword } from "@/server/auth/password";
import { isLocked, registerFailure, registerSuccess } from "@/server/auth/lockout";
import { LIMITS, rateLimit } from "@/server/security/rate-limit";
import { MFA_REQUIRED_ROLES } from "@/server/rbac";
import type { User } from "@/generated/prisma/client";

export type AuthResult =
  | { ok: true; user: User; mfa: "none" | "verify" | "enroll" }
  | { ok: false; reason: "invalid" | "locked" | "rate_limited" };

/** Exige-t-on la double authentification pour cet utilisateur ? */
export function mfaRequirement(
  user: Pick<User, "platformRole" | "totpEnabledAt">,
): "none" | "verify" | "enroll" {
  if (user.totpEnabledAt) return "verify";
  return user.platformRole && MFA_REQUIRED_ROLES.has(user.platformRole) ? "enroll" : "none";
}

/**
 * Vérifie des identifiants. Message d'échec générique, temps constant pour un email inconnu,
 * limitation par IP et par email, verrouillage progressif du compte.
 */
export async function authenticate(
  emailInput: string,
  password: string,
  ipHash: string | null,
): Promise<AuthResult> {
  const email = emailInput.trim().toLowerCase();
  const [byIp, byEmail] = await Promise.all([
    rateLimit(`login:ip:${ipHash ?? "unknown"}`, LIMITS.login.limit, LIMITS.login.windowMs),
    rateLimit(`login:email:${email}`, LIMITS.loginEmail.limit * 4, LIMITS.loginEmail.windowMs),
  ]);
  if (!byIp.allowed || !byEmail.allowed) return { ok: false, reason: "rate_limited" };

  const user = await db.user.findUnique({ where: { email } });
  if (user && isLocked(user)) {
    await verifyPassword(null, password);
    return { ok: false, reason: "locked" };
  }
  const valid = await verifyPassword(user && !user.deletedAt ? user.passwordHash : null, password);
  if (!user || !valid) {
    if (user) {
      const next = registerFailure(user);
      await db.user.update({ where: { id: user.id }, data: next });
      if (next.lockedUntil) {
        await audit({
          action: "auth.locked",
          actorId: user.id,
          ipHash,
          metadata: { level: next.lockoutLevel },
        });
      }
    }
    return { ok: false, reason: "invalid" };
  }
  await db.user.update({ where: { id: user.id }, data: registerSuccess() });
  await audit({ action: "auth.login", actorId: user.id, ipHash });
  return { ok: true, user, mfa: mfaRequirement(user) };
}
