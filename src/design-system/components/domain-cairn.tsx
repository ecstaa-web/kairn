"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/cn";
import { healthFromScore, HEALTH_LABEL } from "@/design-system/components/status";
import { useMotionPreference } from "@/design-system/motion/preference";
import { ease, stagger } from "@/design-system/motion/tokens";

export type DomainScore = { key: string; label: string; score: number | null };

// Décalages horizontaux en % de la largeur : un empilement naturel, jamais de débordement.
const OFFSETS = [0, 2.2, -1.6, 1.2, -0.9, 0.6];

/**
 * Le cairn des domaines : chaque domaine est une pierre posée sur la précédente.
 * La largeur décroît vers le sommet ; le remplissage de chaque pierre montre son score.
 * Les pierres se posent de bas en haut (cause → effet : on construit sa conformité).
 */
export function DomainCairn({
  domains,
  className,
}: {
  domains: DomainScore[];
  className?: string;
}) {
  const { reduced } = useMotionPreference();
  const ordered = [...domains].reverse();
  return (
    <ol
      className={cn("flex flex-col items-center gap-1.5", className)}
      aria-label="Scores par domaine"
    >
      {ordered.map((d, i) => {
        const fromBottom = ordered.length - 1 - i;
        const width = 100 - fromBottom * 9;
        const health = healthFromScore(d.score);
        const pct = d.score ?? 0;
        return (
          <motion.li
            key={d.key}
            initial={reduced ? false : { opacity: 0, y: -24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              delay: reduced ? 0 : fromBottom * stagger.loose,
              duration: 0.55,
              ease: ease.outExpo,
            }}
            className="relative w-full"
            style={{
              maxWidth: `${width}%`,
              translate: `${OFFSETS[fromBottom % OFFSETS.length]}% 0`,
            }}
          >
            <div className="bg-surface-2 relative overflow-hidden rounded-[22px] shadow-[inset_0_1px_0_rgb(255_255_255/0.05),0_0_0_1px_var(--border)]">
              <motion.div
                aria-hidden
                className="absolute inset-y-0 left-0 origin-left rounded-[22px]"
                style={{
                  width: "100%",
                  background: `linear-gradient(90deg, color-mix(in oklab, var(--${health === "neutral" ? "fg-subtle" : health}) 26%, transparent), color-mix(in oklab, var(--${health === "neutral" ? "fg-subtle" : health}) 10%, transparent))`,
                }}
                initial={{ scaleX: reduced ? pct / 100 : 0 }}
                animate={{ scaleX: pct / 100 }}
                transition={{
                  delay: reduced ? 0 : fromBottom * stagger.loose + 0.2,
                  duration: 0.9,
                  ease: ease.outExpo,
                }}
              />
              <div className="relative flex items-center justify-between gap-3 px-4 py-2.5">
                <span className="truncate text-[0.9375rem] font-[560]">{d.label}</span>
                <span className="flex shrink-0 items-baseline gap-2">
                  <span className="sr-only">{HEALTH_LABEL[health]}, </span>
                  <span className="tabular text-[1.0625rem] font-[650]">{d.score ?? "–"}</span>
                  <span className="text-fg-subtle text-[0.75rem]" aria-hidden>
                    /100
                  </span>
                </span>
              </div>
            </div>
          </motion.li>
        );
      })}
    </ol>
  );
}
