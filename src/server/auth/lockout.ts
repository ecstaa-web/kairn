/** Seuil d'échecs consécutifs avant verrouillage. */
export const MAX_FAILED_LOGINS = 5;

/** Durées de verrouillage progressives (minutes) : 1, 5, 15 puis 60. */
const LOCK_MINUTES = [1, 5, 15, 60] as const;

export type LockState = { failedLogins: number; lockoutLevel: number; lockedUntil: Date | null };

export function isLocked(state: Pick<LockState, "lockedUntil">, now = new Date()): boolean {
  return state.lockedUntil !== null && state.lockedUntil > now;
}

/** Calcule l'état après un échec de connexion. */
export function registerFailure(state: LockState, now = new Date()): LockState {
  const failedLogins = state.failedLogins + 1;
  if (failedLogins < MAX_FAILED_LOGINS) return { ...state, failedLogins };
  const minutes = LOCK_MINUTES[Math.min(state.lockoutLevel, LOCK_MINUTES.length - 1)] ?? 60;
  return {
    failedLogins: 0,
    lockoutLevel: state.lockoutLevel + 1,
    lockedUntil: new Date(now.getTime() + minutes * 60_000),
  };
}

/** Réinitialise après une connexion réussie. */
export function registerSuccess(): LockState {
  return { failedLogins: 0, lockoutLevel: 0, lockedUntil: null };
}
