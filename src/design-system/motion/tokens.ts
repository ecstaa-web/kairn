/** Jetons de motion (miroir des variables CSS --dur-* et --ease-*). Voir docs/MOTION.md. */
export const duration = {
  instant: 0.1,
  fast: 0.2,
  normal: 0.4,
  slow: 0.7,
  cinematic: 1.2,
} as const;

export const ease = {
  outExpo: [0.16, 1, 0.3, 1],
  inOut: [0.65, 0, 0.35, 1],
  in: [0.7, 0, 0.84, 0],
} as const satisfies Record<string, readonly [number, number, number, number]>;

export const spring = {
  soft: { type: "spring", stiffness: 170, damping: 26, mass: 1 },
  snappy: { type: "spring", stiffness: 400, damping: 30, mass: 0.8 },
} as const;

export const stagger = { tight: 0.04, base: 0.07, loose: 0.12 } as const;

/** Plafonne une cascade : au-delà de 8 éléments, la durée totale reste ≤ 400 ms. */
export function staggerFor(count: number, step: number = stagger.base): number {
  return count > 8 ? Math.min(step, 0.4 / count) : step;
}

/** Les sorties sont plus rapides que les entrées (~60 %). */
export const exitFactor = 0.6;
