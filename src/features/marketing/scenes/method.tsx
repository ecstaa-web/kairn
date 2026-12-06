"use client";

import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/cn";
import { MockFix, MockMeasure, MockProve } from "@/features/marketing/mockups";
import { useScrollProgress } from "@/features/marketing/use-scroll-progress";

const STEPS = [
  {
    title: "Mesurer",
    text: "Un audit guidé, une question à la fois, en langage clair. Vous savez où vous en êtes sur chaque domaine.",
    Mock: MockMeasure,
  },
  {
    title: "Corriger",
    text: "Un plan d'action classé par gain et par effort. Chaque action terminée fait monter votre score, en direct.",
    Mock: MockFix,
  },
  {
    title: "Prouver",
    text: "Vos justificatifs sont rangés, datés, rappelés avant expiration. Une page de confiance les montre à vos clients.",
    Mock: MockProve,
  },
];

function Stacked({ className }: { className?: string }) {
  return (
    <div className={cn("py-[var(--space-section)]", className)}>
      <div className="container-k">
        <h2 className="text-h1">Trois temps. Trente jours.</h2>
        <ol className="mt-14 grid gap-16">
          {STEPS.map((s, i) => (
            <li key={s.title} className="grid items-center gap-8 lg:grid-cols-2">
              <div>
                <p className="text-accent text-[0.9375rem] font-[600]">Étape {i + 1}</p>
                <h3 className="text-h2 mt-2">{s.title}</h3>
                <p className="text-lead mt-4">{s.text}</p>
              </div>
              <s.Mock />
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
  const { ref, step, reduced } = useScrollProgress<HTMLDivElement>({ steps: 3 });
  const Active = STEPS[step]!.Mock;
  return (
    <section id="methode" aria-label="La méthode Kairn : mesurer, corriger, prouver">
      <Stacked className={reduced ? undefined : "lg:sr-only"} />
      {reduced ? null : (
        <div ref={ref} className="relative hidden h-[300svh] lg:block">
          <div className="sticky top-0 flex h-svh items-center">
            <div className="container-k grid w-full items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
              <div>
                <p className="text-h1" aria-hidden>
                  Trois temps. Trente jours.
                </p>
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
