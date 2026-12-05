import { AlertTriangle, CheckCircle2, CircleDashed, OctagonAlert } from "lucide-react";
import { cn } from "@/lib/cn";

export type Health = "ok" | "warn" | "crit" | "neutral";

const STYLES: Record<Health, { cls: string; Icon: typeof CheckCircle2 }> = {
  ok: { cls: "bg-ok-soft text-ok", Icon: CheckCircle2 },
  warn: { cls: "bg-warn-soft text-warn", Icon: AlertTriangle },
  crit: { cls: "bg-crit-soft text-crit", Icon: OctagonAlert },
  neutral: { cls: "bg-surface-2 text-fg-muted", Icon: CircleDashed },
};

/** Statut : toujours icône + libellé (la couleur n'est jamais le seul vecteur d'information). */
export function StatusPill({
  health,
  children,
  className,
}: {
  health: Health;
  children: React.ReactNode;
  className?: string;
}) {
  const { cls, Icon } = STYLES[health];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.8125rem] font-[560]",
        cls,
        className,
      )}
    >
      <Icon aria-hidden className="size-3.5" />
      {children}
    </span>
  );
}

export function healthFromScore(score: number | null | undefined): Health {
  if (score === null || score === undefined) return "neutral";
  if (score >= 75) return "ok";
  if (score >= 50) return "warn";
  return "crit";
}

export const HEALTH_LABEL: Record<Health, string> = {
  ok: "Sous contrôle",
  warn: "À renforcer",
  crit: "Prioritaire",
  neutral: "Non évalué",
};

export function Badge({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "bg-surface-2 text-fg-muted inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[0.8125rem] font-[540] shadow-[inset_0_0_0_1px_var(--border)]",
        className,
      )}
      {...props}
    />
  );
}

export function Kbd({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        "bg-surface-2 text-fg-muted inline-flex h-5 min-w-5 items-center justify-center rounded-[5px] px-1.5 font-mono text-[0.6875rem] shadow-[inset_0_-1px_0_var(--border-strong),inset_0_0_0_1px_var(--border)]",
        className,
      )}
    >
      {children}
    </kbd>
  );
}
