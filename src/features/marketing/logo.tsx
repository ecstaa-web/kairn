import { cn } from "@/lib/cn";

/** Logo : trois pierres empilées, la plus haute en Iris. */
export function Logo({ className, withWord = true }: { className?: string; withWord?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg viewBox="0 0 28 28" className="size-7" aria-hidden>
        <rect x="3" y="18" width="22" height="7" rx="3.5" fill="var(--surface-3)" />
        <rect
          x="6"
          y="10"
          width="16"
          height="7"
          rx="3.5"
          fill="color-mix(in oklab, var(--fg) 30%, var(--surface-3))"
        />
        <rect x="9.5" y="2" width="10" height="7" rx="3.5" fill="var(--accent)" />
      </svg>
      {withWord ? (
        <span className="text-[1.1875rem] font-[680] tracking-[-0.03em] [font-stretch:112%]">
          Kairn
        </span>
      ) : null}
    </span>
  );
}
