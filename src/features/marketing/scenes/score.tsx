"use client";

import { useRef } from "react";
import { DomainCairn } from "@/design-system/components/domain-cairn";
import { useScrollProgress } from "@/features/marketing/use-scroll-progress";
import { Parallax, Reveal } from "@/features/marketing/motion-kit";
import { useT } from "@/i18n/client";

const TARGET = 78;
const SCORES = { einvoicing: 84, cyber: 76, gdpr: 81, nis2: 62 } as const;

/** Scène 4 : l'anneau géant se remplit au rythme du défilement ; le score se lit aussi en chiffres. */
export function ScoreScene() {
  const t = useT();
  const sc = t.home.score;
  const DOMAINS = (Object.keys(SCORES) as (keyof typeof SCORES)[]).map((key) => ({
    key,
    label: t.home.domains[key],
    score: SCORES[key],
  }));
  const arc = useRef<SVGCircleElement>(null);
  const num = useRef<HTMLSpanElement>(null);
  const R = 180;
  const C = 2 * Math.PI * R;
  const { ref, reduced } = useScrollProgress<HTMLElement>({
    start: "top 60%",
    end: "center center",
    onUpdate: (p) => {
      const v = Math.round(TARGET * p);
      arc.current?.setAttribute("stroke-dashoffset", String(C * (1 - v / 100)));
      if (num.current) num.current.textContent = String(v);
    },
  });

  return (
    <section ref={ref} aria-labelledby="score-title" className="py-[var(--space-section)]">
      <div className="container-k grid items-center gap-14 lg:grid-cols-2">
        <div
          className="relative mx-auto aspect-square w-full max-w-[460px]"
          role="img"
          aria-label={sc.aria(TARGET)}
        >
          <div
            aria-hidden
            className="absolute inset-[8%] rounded-full bg-[radial-gradient(closest-side,var(--glow),transparent)]"
          />
          <svg viewBox="0 0 400 400" className="relative size-full -rotate-90" aria-hidden>
            <circle
              cx="200"
              cy="200"
              r={R}
              fill="none"
              stroke="var(--surface-3)"
              strokeWidth="18"
            />
            <circle
              ref={arc}
              cx="200"
              cy="200"
              r={R}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="18"
              strokeLinecap="round"
              strokeDasharray={C}
              strokeDashoffset={reduced ? C * (1 - TARGET / 100) : C}
            />
          </svg>
          <div className="absolute inset-0 grid place-items-center text-center" aria-hidden>
            <div>
              <span
                ref={num}
                className="block text-[clamp(5rem,14vw,9rem)] leading-none font-[680] tracking-[-0.06em] [font-stretch:115%]"
              >
                {reduced ? TARGET : 0}
              </span>
              <span className="text-fg-muted text-[1rem]">{sc.outOf}</span>
            </div>
          </div>
        </div>
        <Parallax speed={-40}>
          <Reveal>
            <h2 id="score-title" className="text-h1 max-w-[14ch]">
              {sc.title}
            </h2>
            <p className="text-lead mt-6 max-w-[34rem]">{sc.lead}</p>
          </Reveal>
          <Reveal delay={0.15}>
            <DomainCairn domains={DOMAINS} className="mt-10 max-w-[520px]" />
            <p className="text-fg-subtle mt-4 text-[0.8125rem]">{sc.example}</p>
          </Reveal>
        </Parallax>
      </div>
    </section>
  );
}
