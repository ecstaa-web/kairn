import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { db } from "@/server/db";
import { env } from "@/config/env";
import { randomToken, sha256 } from "@/server/security/crypto";

const IDLE_MS = 7 * 24 * 3600_000;
const ABSOLUTE_MS = 30 * 24 * 3600_000;
const REFRESH_AFTER_MS = 3600_000;

export function sessionCookieName(): string {
  return isSecure() ? "__Host-kairn_session" : "kairn_session";
}

function isSecure(): boolean {
  return env().APP_URL.startsWith("https://");
}

export async function createSessionRecord(input: {
  userId: string;
  mfaVerified: boolean;
  ipHash: string | null;
  userAgent: string | null;
  activeOrgId?: string | null;
}): Promise<{ token: string; expiresAt: Date }> {
  const token = randomToken();
  const now = Date.now();
  const expiresAt = new Date(now + IDLE_MS);
  await db.session.create({
    data: {
      tokenHash: sha256(token),
      userId: input.userId,
      mfaVerifiedAt: input.mfaVerified ? new Date() : null,
      ipHash: input.ipHash,
      userAgent: input.userAgent?.slice(0, 200) ?? null,
      activeOrgId: input.activeOrgId ?? null,
      expiresAt,
      absoluteExpiry: new Date(now + ABSOLUTE_MS),
    },
  });
  return { token, expiresAt };
}

export async function setSessionCookie(token: string, expiresAt: Date): Promise<void> {
  (await cookies()).set(sessionCookieName(), token, {
    httpOnly: true,
    secure: isSecure(),
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

/** Lit et valide la session courante (une seule requête par rendu grâce à cache()). */
export const getSession = cache(async () => {
  const token = (await cookies()).get(sessionCookieName())?.value;
  if (!token) return null;
  return findValidSession(token);
});

export async function findValidSession(token: string) {
  const session = await db.session.findUnique({
    where: { tokenHash: sha256(token) },
    include: { user: true },
  });
  const now = new Date();
  if (
    !session ||
    session.expiresAt <= now ||
    session.absoluteExpiry <= now ||
    session.user.deletedAt
  ) {
    return null;
  }
  if (now.getTime() - session.lastSeenAt.getTime() > REFRESH_AFTER_MS) {
    const expiresAt = new Date(Math.min(now.getTime() + IDLE_MS, session.absoluteExpiry.getTime()));
    await db.session.update({ where: { id: session.id }, data: { lastSeenAt: now, expiresAt } });
  }
  return session;
}

export async function destroyCurrentSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(sessionCookieName())?.value;
  if (token) await db.session.deleteMany({ where: { tokenHash: sha256(token) } });
  store.delete(sessionCookieName());
}

export async function revokeAllSessions(userId: string): Promise<void> {
  await db.session.deleteMany({ where: { userId } });
}

export type SessionWithUser = NonNullable<Awaited<ReturnType<typeof findValidSession>>>;
