"use client";

import Link from "next/link";
import { Button } from "@/design-system/components/button";
import { Reveal, TiltCard } from "@/features/marketing/motion-kit";
import { useT } from "@/i18n/client";

/** Scène 8 : invitation au diagnostic, montrant une question réelle du parcours. */
export function DiagnosticTeaser({ sample, total }: { sample: string; total: number }) {
  const t = useT();
  return (
    <section aria-labelledby="diag-title" className="py-[var(--space-section)]">
      <div className="container-k">
        <Reveal>
          <TiltCard className="rounded-[28px]">
            <div className="bg-surface-1 shadow-2 relative isolate overflow-hidden rounded-[28px] px-6 py-16 text-center sm:px-16 sm:py-24">
              <div
                aria-hidden
                className="absolute inset-0 -z-10 bg-[radial-gradient(60%_55%_at_50%_0%,var(--glow),transparent)]"
              />
              <p className="text-fg-muted tabular text-[0.9375rem]">
                {t.home.teaser.counter(total)}
              </p>
              <h2 id="diag-title" className="text-h1 mx-auto mt-5 max-w-[20ch]">
                {sample}
              </h2>
              <p className="text-lead mx-auto mt-6 max-w-[34rem]">{t.home.teaser.lead}</p>
              <div className="mt-10 flex justify-center">
                <Button asChild size="lg" magnetic>
                  <Link href="/diagnostic">{t.common.diagnosticCta}</Link>
                </Button>
              </div>
            </div>
          </TiltCard>
        </Reveal>
      </div>
    </section>
  );
}
