"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/cn";
import { useMotionPreference } from "@/design-system/motion/preference";

/**
 * État vide : une illustration légère (trois pierres qui attendent d'être posées),
 * une phrase qui dit quoi faire, un seul appel à l'action.
 */
export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}) {
  const { reduced } = useMotionPreference();
  const stones = [
    { w: 64, x: 0, y: 30 },
    { w: 48, x: 6, y: 14 },
    { w: 30, x: -2, y: 0 },
  ];
  return (
    <div className={cn("flex flex-col items-center px-6 py-14 text-center", className)}>
      <svg width="120" height="70" viewBox="-60 -10 120 70" aria-hidden className="mb-6">
        {stones.map((s, i) => (
          <motion.g
            key={i}
            initial={reduced ? false : { opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              delay: reduced ? 0 : 0.1 + i * 0.12,
              duration: 0.6,
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            <rect
              x={s.x - s.w / 2}
              y={s.y}
              width={s.w}
              height={14}
              rx={7}
              fill={i === 2 ? "var(--accent-soft)" : "var(--surface-3)"}
              stroke={i === 2 ? "var(--accent)" : "var(--border-strong)"}
              strokeDasharray={i === 2 ? "4 3" : undefined}
            />
          </motion.g>
        ))}
      </svg>
      <h3 className="text-h3 max-w-md">{title}</h3>
      <p className="text-fg-muted mt-2 max-w-md text-[0.9375rem]">{description}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("skeleton h-4", className)} />;
}
