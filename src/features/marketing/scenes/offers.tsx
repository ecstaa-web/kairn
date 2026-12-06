"use client";

import { Pricing } from "@/features/marketing/pricing";
import { Reveal } from "@/features/marketing/motion-kit";
import type { PlansFile } from "@/content/load";
import { useT } from "@/i18n/client";

/** Scène 7 : les offres, avec bascule mensuel/annuel et calculateur d'effectif. */
export function Offers({ plans }: { plans: PlansFile }) {
  const o = useT().home.offers;
  return (
    <section id="offres" aria-labelledby="offers-title" className="py-[var(--space-section)]">
      <div className="container-k">
        <Reveal>
          <h2 id="offers-title" className="text-h1 max-w-[16ch]">
            {o.title}
          </h2>
          <p className="text-lead mt-6 max-w-[36rem]">{o.lead}</p>
        </Reveal>
        <div className="mt-12">
          <Pricing data={plans} />
        </div>
      </div>
    </section>
  );
}
