"use client";

import Link from "next/link";
import { Button } from "@/design-system/components/button";
import { CairnStatic } from "@/features/marketing/three/cairn-static";
import { Parallax, Reveal } from "@/features/marketing/motion-kit";
import { useT } from "@/i18n/client";

/** Scène 9 : retour au cairn, une phrase, un seul bouton. */
export function FinalCall() {
  const t = useT();
  return (
    <section
      aria-labelledby="final-title"
      className="relative isolate overflow-hidden py-[var(--space-section)]"
    >
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 -z-10 h-[70%] bg-[radial-gradient(50%_60%_at_50%_100%,var(--glow),transparent)]"
      />
      <div className="container-k grid justify-items-center text-center">
        <Parallax speed={-50}>
          <CairnStatic
            idPrefix="cairn-final"
            decorative
            className="cairn-float w-[min(240px,56vw)]"
          />
        </Parallax>
        <Reveal>
          <h2 id="final-title" className="text-display text-sheen mt-6 max-w-[12ch]">
            {t.home.final.title}
          </h2>
          <p className="text-lead mx-auto mt-6 max-w-[32rem]">{t.company.promise}</p>
          <div className="mt-10">
            <Button asChild size="lg" magnetic>
              <Link href="/diagnostic">{t.common.diagnosticCta}</Link>
            </Button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
