"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/cn";
import { useMotionPreference } from "@/design-system/motion/preference";
import { duration, ease } from "@/design-system/motion/tokens";

/** Barre de progression qui se remplit ; libellé accessible obligatoire. */
export function Progress({
  value,
  max = 100,
  label,
  tone = "accent",
  className,
}: {
  value: number;
  max?: number;
  label: string;
  tone?: "accent" | "ok" | "warn" | "crit";
  className?: string;
}) {
  const { reduced } = useMotionPreference();
  const pct = Math.max(0, Math.min(1, value / max));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.round(value)}
      className={cn("bg-surface-3 h-1.5 w-full overflow-hidden rounded-full", className)}
    >
      <motion.div
        className="h-full origin-left rounded-full"
        style={{ background: `var(--${tone})` }}
        initial={{ scaleX: reduced ? pct : 0 }}
        animate={{ scaleX: pct }}
        transition={{ duration: reduced ? 0 : duration.slow, ease: ease.outExpo }}
      />
    </div>
  );
}
