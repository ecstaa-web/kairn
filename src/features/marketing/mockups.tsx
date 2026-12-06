"use client";

import { motion } from "motion/react";
import { Check, FileCheck2, ShieldCheck, Upload } from "lucide-react";
import { cn } from "@/lib/cn";
import { ScoreRing } from "@/design-system/components/score-ring";
import { Progress } from "@/design-system/components/progress";
import { StatusPill } from "@/design-system/components/status";
import { useT } from "@/i18n/client";

/** Fenêtre d'application stylisée pour les maquettes de la vitrine (illustratives, données fictives). */
export function AppFrame({
  title,
  children,
  className,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("bg-surface-1 shadow-3 overflow-hidden rounded-[22px]", className)}>
      <div className="border-border flex items-center gap-2 border-b px-4 py-3">
        <span className="bg-surface-3 size-2.5 rounded-full" />
        <span className="bg-surface-3 size-2.5 rounded-full" />
        <span className="bg-surface-3 size-2.5 rounded-full" />
        <span className="text-fg-subtle ml-3 text-[0.8125rem]">{title}</span>
      </div>
      <div className="p-5 sm:p-6">{children}</div>
    </div>
  );
}

export function MockMeasure() {
  const m = useT().mocks;
  return (
    <AppFrame title={m.audit}>
      <div className="flex items-center justify-between text-[0.8125rem]">
        <span className="text-fg-muted">{m.question}</span>
        <span className="text-fg-subtle">{m.saved}</span>
      </div>
      <Progress value={28} label={m.progress} className="mt-3" />
      <p className="mt-6 text-[1.25rem] leading-snug font-[620] tracking-[-0.02em]">{m.mfa}</p>
      <div className="mt-5 grid gap-2">
        {m.answers.map((a, i) => (
          <div
            key={a}
            className={cn(
              "rounded-[12px] px-4 py-3 text-[0.9375rem] shadow-[inset_0_0_0_1px_var(--border-strong)]",
              i === 1 && "bg-accent-soft shadow-[inset_0_0_0_1.5px_var(--accent)]",
            )}
          >
            {a}
          </div>
        ))}
      </div>
    </AppFrame>
  );
}

const ACTION_META = [
  { pts: 6, done: true },
  { pts: 5, done: true },
  { pts: 4, done: false },
];

export function MockFix() {
  const m = useT().mocks;
  const ACTIONS = m.actions.map((t, i) => ({ t, ...ACTION_META[i]! }));
  return (
    <AppFrame title={m.plan}>
      <div className="flex items-center gap-5">
        <ScoreRing score={71} size={104} stroke={8} delta={6} />
        <div>
          <p className="text-[1.0625rem] font-[620]">{m.week}</p>
          <p className="text-fg-muted text-[0.875rem]">{m.ranked}</p>
        </div>
      </div>
      <ul className="mt-5 grid gap-2">
        {ACTIONS.map((a, i) => (
          <motion.li
            key={a.t}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 + i * 0.08 }}
            className="bg-surface-2 flex items-center gap-3 rounded-[12px] px-3.5 py-3"
          >
            <span
              className={cn(
                "grid size-5 place-items-center rounded-[6px]",
                a.done ? "bg-accent" : "shadow-[inset_0_0_0_1.5px_var(--border-strong)]",
              )}
            >
              {a.done ? <Check className="size-3.5 text-[var(--accent-fg)]" aria-hidden /> : null}
            </span>
            <span
              className={cn(
                "flex-1 text-[0.9375rem]",
                a.done && "text-fg-muted decoration-fg-subtle line-through",
              )}
            >
              {a.t}
            </span>
            <span className="tabular text-ok text-[0.8125rem] font-[600]">+{a.pts} pts</span>
          </motion.li>
        ))}
      </ul>
    </AppFrame>
  );
}

const PROOF_STATUS = ["ok", "ok", "warn", "ok"] as const;

export function MockProve() {
  const m = useT().mocks;
  return (
    <AppFrame title={m.vault}>
      <div className="grid grid-cols-2 gap-3">
        {m.proofs
          .map((x, i) => ({ ...x, s: PROOF_STATUS[i]! }))
          .map((p) => (
            <div key={p.n} className="bg-surface-2 rounded-[14px] p-3.5">
              <FileCheck2 className="text-fg-muted size-5" aria-hidden />
              <p className="mt-3 text-[0.875rem] leading-snug font-[580]">{p.n}</p>
              <StatusPill health={p.s} className="mt-2.5">
                {p.d}
              </StatusPill>
            </div>
          ))}
      </div>
      <div className="bg-accent-soft mt-4 flex items-center justify-between rounded-[14px] px-4 py-3">
        <span className="flex items-center gap-2 text-[0.9375rem] font-[600]">
          <ShieldCheck className="text-accent size-5" aria-hidden /> {m.verified}
        </span>
        <span className="text-fg-muted flex items-center gap-1.5 text-[0.8125rem]">
          <Upload className="size-3.5" aria-hidden /> {m.published}
        </span>
      </div>
    </AppFrame>
  );
}
