"use client";

import Link from "next/link";
import { Button } from "@/design-system/components/button";
import { CairnStage } from "@/features/marketing/three/cairn-stage";
import { useScrollProgress } from "@/features/marketing/use-scroll-progress";
import { company } from "@/config/company";

const TITLE = ["Votre", "conformité,", "sous", "contrôle."];

/** Scène 1 : titre monumental révélé mot par mot (CSS, sans attendre le JavaScript), cairn 3D. */
export function Hero() {
  const { ref, progress } = useScrollProgress<HTMLElement>({ start: "top top", end: "bottom top" });
  return (
    <section
      ref={ref}
      aria-labelledby="hero-title"
      className="relative isolate overflow-hidden pt-28 sm:pt-32"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[120vh] bg-[radial-gradient(60%_50%_at_70%_30%,var(--glow),transparent_70%)] opacity-70"
      />
      <div className="container-wide grid min-h-[calc(100svh-7rem)] items-center gap-6 lg:grid-cols-[1.15fr_1fr]">
        <div className="relative z-10 py-8">
          <h1 id="hero-title" className="text-display max-w-[11ch]">
            {TITLE.map((w, i) => (
              <span
                key={w}
                className="word-rise inline-block pr-[0.22em]"
                style={{ animationDelay: `${60 + i * 90}ms` }}
              >
                {w}
              </span>
            ))}
          </h1>
          <p className="text-lead fade-up mt-7 max-w-[34rem]" style={{ animationDelay: "380ms" }}>
            {company.promise} Facturation électronique, cybersécurité, RGPD et NIS2, pilotés pour
            les PME de 10 à 250 salariés.
          </p>
          <div
            className="fade-up mt-10 flex flex-wrap items-center gap-4"
            style={{ animationDelay: "480ms" }}
          >
            <Button asChild size="lg" magnetic>
              <Link href="/diagnostic">Faire mon diagnostic gratuit</Link>
            </Button>
            <Button asChild size="lg" variant="ghost">
              <Link href="#methode">Voir la méthode</Link>
            </Button>
          </div>
          <p
            className="fade-up text-fg-subtle mt-6 text-[0.875rem]"
            style={{ animationDelay: "560ms" }}
          >
            10 questions, 3 minutes, sans création de compte.
          </p>
        </div>
        <CairnStage progress={progress} className="mx-auto w-full max-w-[560px] lg:max-w-none" />
      </div>
    </section>
  );
}
