"use client";

import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/cn";
import { MockFix, MockMeasure, MockProve } from "@/features/marketing/mockups";
import { useScrollProgress } from "@/features/marketing/use-scroll-progress";
import { Reveal } from "@/features/marketing/motion-kit";
import { useT } from "@/i18n/client";

const MOCKS = [MockMeasure, MockFix, MockProve];

function useSteps() {
  const t = useT();
  return t.home.method.steps.map((s, i) => ({ ...s, Mock: MOCKS[i]! }));
}

function Stacked({ className }: { className?: string }) {
  const t = useT();
  const STEPS = useSteps();
  return (
    <div className={cn("py-[var(--space-section)]", className)}>
      <div className="container-k">
        <h2 className="text-h1">{t.home.method.title}</h2>
        <ol className="mt-14 grid gap-16">
          {STEPS.map((s, i) => (
            <li key={s.title} className="grid items-center gap-8 lg:grid-cols-2">
              <Reveal>
                <p className="text-accent text-[0.9375rem] font-[600]">
                  {t.home.method.step(i + 1)}
                </p>
                <h3 className="text-h2 mt-2">{s.title}</h3>
                <p className="text-lead mt-4">{s.text}</p>
              </Reveal>
              <Reveal delay={0.1}>
                <s.Mock />
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/**
 * Scène 3 : la méthode. Sur grand écran, épinglée : la maquette se transforme à chaque étape
 * du défilement. Sur mobile et en mouvement réduit, les trois étapes sont simplement empilées.
 */
export function Method() {
  const t = useT();
  const STEPS = useSteps();
  const { ref, step, reduced } = useScrollProgress<HTMLDivElement>({ steps: 3 });
  const Active = STEPS[step]!.Mock;
  return (
    <section id="methode" aria-label={t.home.method.aria}>
      <Stacked className={reduced ? undefined : "lg:sr-only"} />
      {reduced ? null : (
        <div ref={ref} className="relative hidden h-[300svh] lg:block">
          <div className="sticky top-0 flex h-svh items-center">
            <div className="container-k grid w-full items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
              <div>
                <p className="text-h1" aria-hidden>
                  {t.home.method.title}
                </p>
                <div
                  className="bg-surface-3 mt-6 h-1 w-48 overflow-hidden rounded-full"
                  aria-hidden
                >
                  <div
                    className="bg-accent h-full rounded-full transition-[width] duration-[var(--dur-normal)] ease-[var(--ease-out-expo)]"
                    style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
                  />
                </div>
                <ol className="mt-10 grid gap-2" aria-hidden>
                  {STEPS.map((s, i) => (
                    <li
                      key={s.title}
                      className={cn(
                        "rounded-[16px] p-5 transition-[background-color,opacity] duration-[var(--dur-normal)]",
                        i === step ? "bg-surface-1 shadow-1" : "text-fg-subtle",
                      )}
                    >
                      <p className="flex items-baseline gap-3 text-[1.375rem] font-[640] tracking-[-0.025em]">
                        <span
                          className={cn(
                            "text-[0.9375rem] font-[600]",
                            i === step ? "text-accent" : "text-fg-subtle",
                          )}
                        >
                          {i + 1}
                        </span>
                        {s.title}
                      </p>
                      <motion.p
                        initial={false}
                        animate={{ height: i === step ? "auto" : 0, opacity: i === step ? 1 : 0 }}
                        className="text-fg-muted overflow-hidden pl-7 text-[1rem] leading-relaxed"
                      >
                        <span className="block pt-2">{s.text}</span>
                      </motion.p>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="relative min-h-[460px]" aria-hidden>
                <div className="absolute inset-[-10%] -z-10 bg-[radial-gradient(closest-side,var(--glow),transparent)] opacity-60" />
                <AnimatePresence mode="wait">
                  <motion.div
                    key={step}
                    initial={{ opacity: 0, y: 24, scale: 0.97, rotateX: 6 }}
                    animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
                    exit={{ opacity: 0, y: -16, scale: 0.98, transition: { duration: 0.2 } }}
                    transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                    style={{ transformPerspective: 1200 }}
                  >
                    <Active />
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
