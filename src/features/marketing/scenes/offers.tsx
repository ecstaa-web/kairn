import { Pricing } from "@/features/marketing/pricing";
import type { PlansFile } from "@/content/load";

/** Scène 7 : les offres, avec bascule mensuel/annuel et calculateur d'effectif. */
export function Offers({ plans }: { plans: PlansFile }) {
  return (
    <section id="offres" aria-labelledby="offers-title" className="py-[var(--space-section)]">
      <div className="container-k">
        <h2 id="offers-title" className="text-h1 max-w-[16ch]">
          Un prix lisible, à votre taille.
        </h2>
        <p className="text-lead mt-6 max-w-[36rem]">
          Un abonnement selon votre effectif, des frais d&apos;installation pour l&apos;audit
          initial. Rien de caché.
        </p>
        <div className="mt-14">
          <Pricing data={plans} />
        </div>
      </div>
    </section>
  );
}
