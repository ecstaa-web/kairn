import type { Metadata } from "next";
import { getPlans } from "@/content/load";
import { Pricing } from "@/features/marketing/pricing";

export const metadata: Metadata = {
  title: "Offres · Kairn",
  description:
    "Abonnements Kairn de 300 à 800 € HT par mois selon votre effectif, frais d'installation inclus pour l'audit initial.",
};

const FAQ = [
  {
    q: "Que couvrent les frais d'installation ?",
    a: "L'audit initial sur les quatre domaines, réalisé avec votre consultant, la configuration de votre espace et la première version de votre plan d'action.",
  },
  {
    q: "Puis-je changer d'offre ?",
    a: "Oui, à tout moment. Le changement prend effet à la période suivante ; aucun nouveau frais d'installation n'est facturé.",
  },
  {
    q: "Que se passe-t-il si un paiement échoue ?",
    a: "Nous vous prévenons et relançons. Sans régularisation, votre espace passe en lecture seule : vos données restent consultables et exportables.",
  },
  {
    q: "Kairn remplace-t-il un avocat ou un RSSI ?",
    a: "Non. Kairn est une aide à la décision : il vous dit où vous en êtes, quoi corriger et comment le prouver. Pour un avis juridique, un professionnel reste indispensable.",
  },
  {
    q: "Où sont hébergées mes données ?",
    a: "Dans l'Union européenne. Vous pouvez exporter toutes les données de votre organisation et en demander la suppression complète.",
  },
];

export default function OffersPage() {
  return (
    <>
      <section className="container-k pt-36 pb-24" aria-labelledby="offres-title">
        <h1 id="offres-title" className="text-h1 max-w-[16ch]">
          Un prix lisible, à votre taille.
        </h1>
        <p className="text-lead mt-6 max-w-[38rem]">
          Choisissez votre effectif : nous vous indiquons l&apos;offre adaptée. Tous les prix sont
          hors taxes.
        </p>
        <div className="mt-14">
          <Pricing data={getPlans()} planHeading="h2" />
        </div>
      </section>
      <section className="container-k pb-[var(--space-section)]" aria-labelledby="faq-title">
        <h2 id="faq-title" className="text-h2">
          Questions fréquentes
        </h2>
        <div className="mt-8 grid max-w-[48rem] gap-2">
          {FAQ.map((f) => (
            <details key={f.q} className="group bg-surface-1 shadow-1 rounded-[16px] px-6 py-5">
              <summary className="cursor-pointer list-none text-[1.0625rem] font-[600] [&::-webkit-details-marker]:hidden">
                <span className="flex items-center justify-between gap-4">
                  {f.q}
                  <span
                    aria-hidden
                    className="text-fg-subtle text-[1.25rem] transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </span>
              </summary>
              <p className="text-fg-muted mt-3 leading-relaxed">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
