"use client";

import { motion } from "motion/react";
import { useId } from "react";
import { cn } from "@/lib/cn";
import { spring } from "@/design-system/motion/tokens";
import type { AnswerValue } from "@/features/scoring/engine";
import { ANSWER_LABEL, ANSWER_VALUES } from "../bundle";

const PILL: Record<AnswerValue, string> = {
  yes: "bg-ok-soft shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--ok)_45%,transparent)]",
  partial: "bg-warn-soft shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--warn)_45%,transparent)]",
  no: "bg-crit-soft shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--crit)_45%,transparent)]",
  unknown: "bg-surface-3 shadow-1",
  na: "bg-surface-3 shadow-1",
};

const TONE: Record<AnswerValue, string> = {
  yes: "text-ok",
  partial: "text-warn",
  no: "text-crit",
  unknown: "text-fg",
  na: "text-fg-muted",
};

/**
 * Choix de réponse : vrais boutons radio (flèches du clavier, lecteurs d'écran), habillés en
 * segments. La pastille de sélection glisse d'une option à l'autre.
 */
export function AnswerControl({
  name,
  legend,
  value,
  onChange,
  disabled,
  compact,
}: {
  name: string;
  legend: string;
  value: AnswerValue | undefined;
  onChange: (v: AnswerValue) => void;
  disabled?: boolean;
  compact?: boolean;
}) {
  const id = useId();
  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="sr-only">{legend}</legend>
      <div
        className={cn(
          "bg-surface-2/70 flex flex-wrap gap-1 rounded-[14px] p-1",
          compact && "rounded-[12px]",
        )}
      >
        {ANSWER_VALUES.map((v) => {
          const checked = value === v;
          return (
            <label
              key={v}
              className={cn(
                "relative flex cursor-pointer items-center justify-center rounded-[10px] text-center font-[560] transition-colors select-none",
                compact
                  ? "h-9 min-w-[4.5rem] flex-1 px-2.5 text-[0.8125rem]"
                  : "h-11 min-w-[6.5rem] flex-1 px-3 text-[0.9375rem]",
                checked ? TONE[v] : "text-fg-muted hover:text-fg",
                "has-[:focus-visible]:outline-accent has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2",
              )}
            >
              <input
                type="radio"
                name={`${id}-${name}`}
                value={v}
                checked={checked}
                onChange={() => onChange(v)}
                className="sr-only"
              />
              {checked ? (
                <motion.span
                  layoutId={`${id}-pill`}
                  transition={spring.snappy}
                  className={cn("absolute inset-0 rounded-[10px]", PILL[v])}
                  aria-hidden
                />
              ) : null}
              <span className="relative">{ANSWER_LABEL[v]}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
