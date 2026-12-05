"use client";

import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/cn";
import { Counter } from "@/design-system/components/counter";
import { healthFromScore, HEALTH_LABEL } from "@/design-system/components/status";
import { useMotionPreference } from "@/design-system/motion/preference";
import { duration, ease } from "@/design-system/motion/tokens";

const COLORS = {
  ok: "var(--ok)",
  warn: "var(--warn)",
  crit: "var(--crit)",
  neutral: "var(--fg-subtle)",
};

type Props = {
  score: number | null;
  size?: number;
  stroke?: number;
  label?: string;
  /** Respiration lente (Pouls Kairn) : rythme selon l'état, stoppée en mouvement réduit. */
  breathing?: boolean;
  /** Gain de points récent, affiché en surimpression (et écrit, pas seulement animé). */
  delta?: number | null;
  className?: string;
};

export function ScoreRing({
  score,
  size = 240,
  stroke = 14,
  label = "Score global",
  breathing,
  delta,
  className,
}: Props) {
  const { reduced } = useMotionPreference();
  const health = healthFromScore(score);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const progress = score === null ? 0 : Math.max(0, Math.min(100, score)) / 100;
  const color = COLORS[health];
  // Plus l'état est fragile, plus le pouls est perceptible (mais toujours lent : période ≥ 4 s).
  const period = health === "crit" ? 4 : health === "warn" ? 5 : 6.5;

  return (
    <div
      role="img"
      aria-label={
        score === null
          ? `${label} : non évalué`
          : `${label} : ${score} sur 100, ${HEALTH_LABEL[health].toLowerCase()}`
      }
      className={cn("relative grid place-items-center", className)}
      style={{ width: size, height: size }}
    >
      <motion.div
        aria-hidden
        className="absolute inset-0 rounded-full"
        style={{
          background: `radial-gradient(closest-side, color-mix(in oklab, ${color} 26%, transparent), transparent 72%)`,
          opacity: 0.8,
        }}
        animate={
          breathing && !reduced ? { scale: [1, 1.05, 1], opacity: [0.65, 1, 0.65] } : undefined
        }
        transition={
          breathing && !reduced
            ? { duration: period, repeat: Infinity, ease: "easeInOut" }
            : undefined
        }
      />
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--surface-3)"
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: reduced ? c * (1 - progress) : c }}
          animate={{ strokeDashoffset: c * (1 - progress) }}
          transition={{ duration: reduced ? 0 : duration.slow * 1.6, ease: ease.outExpo }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div
            className="tabular leading-none font-[680] tracking-[-0.05em]"
            style={{ fontSize: size * 0.28, fontStretch: "112%" }}
          >
            {score === null ? "–" : <Counter value={score} durationS={duration.slow * 1.6} />}
          </div>
          <div className="text-fg-muted mt-1.5 text-[0.8125rem]">
            {score === null ? "Non évalué" : HEALTH_LABEL[health]}
          </div>
        </div>
      </div>
      <AnimatePresence>
        {delta ? (
          <motion.div
            key={delta}
            initial={{ opacity: 0, y: 8, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ type: "spring", stiffness: 400, damping: 26 }}
            className={cn(
              "tabular absolute -top-1 right-[8%] rounded-full px-2.5 py-1 text-[0.8125rem] font-[640]",
              delta > 0 ? "bg-ok-soft text-ok" : "bg-crit-soft text-crit",
            )}
          >
            {delta > 0 ? `+${delta}` : delta} pts
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
