"use client";

import { AnimatePresence, motion } from "motion/react";
import { useMotionPreference } from "@/design-system/motion/preference";

export type Burst = { id: number; x: number; y: number; gain: number | null };

const PARTICLES = 10;

/**
 * Micro-célébration : de petites pierres jaillissent de l'action terminée et le gain s'élève.
 * Le gain reste aussi annoncé par écrit (toast, région live) : l'animation n'est jamais la seule information.
 */
export function Celebration({ bursts }: { bursts: Burst[] }) {
  const { reduced } = useMotionPreference();
  if (reduced) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[60]">
      <AnimatePresence>
        {bursts.map((b) => (
          <motion.div
            key={b.id}
            className="absolute"
            style={{ left: b.x, top: b.y }}
            exit={{ opacity: 0 }}
          >
            {Array.from({ length: PARTICLES }, (_, i) => {
              const angle = (i / PARTICLES) * Math.PI * 2 + (b.id % 7) * 0.3;
              const dist = 34 + (i % 3) * 14;
              return (
                <motion.span
                  key={i}
                  className="absolute block rounded-full"
                  style={{
                    width: i % 3 === 0 ? 7 : 5,
                    height: i % 3 === 0 ? 5 : 4,
                    background: i % 2 ? "var(--accent)" : "var(--ok)",
                    left: -3,
                    top: -2,
                  }}
                  initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                  animate={{
                    x: Math.cos(angle) * dist,
                    y: Math.sin(angle) * dist + 10,
                    opacity: 0,
                    scale: 0.4,
                    rotate: angle * 60,
                  }}
                  transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
                />
              );
            })}
            {b.gain && b.gain > 0 ? (
              <motion.span
                className="text-ok absolute -translate-x-1/2 text-[0.9375rem] font-[700] whitespace-nowrap"
                initial={{ y: -6, opacity: 0, scale: 0.8 }}
                animate={{ y: -44, opacity: [0, 1, 1, 0], scale: 1 }}
                transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1], times: [0, 0.15, 0.7, 1] }}
              >
                +{b.gain} pts
              </motion.span>
            ) : null}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
