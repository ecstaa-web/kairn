import { ShieldCheck } from "lucide-react";
import { legalNotices } from "@/config/company";
import type { Sector } from "@/content/load";

const PRESCRIBERS = [
  "Cabinet Exemple & Associés",
  "Réseau Conseil Atlantique",
  "Expertise Nord Partenaires",
  "Union des Artisans du Sud",
];

/** Scène 6 : la preuve. Badge, témoignages et logos sont fictifs et le disent. */
export function Proof({ sectors }: { sectors: Sector[] }) {
  const testimonials = sectors.filter((s) => s.testimonial).slice(0, 3);
  return (
    <section aria-labelledby="proof-title" className="py-[var(--space-section)]">
      <div className="container-k">
        <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.2fr]">
          <div className="relative mx-auto grid aspect-square w-full max-w-[340px] place-items-center">
            <div
              aria-hidden
              className="absolute inset-0 rounded-full bg-[radial-gradient(closest-side,var(--glow),transparent)]"
            />
            <div className="glass relative grid size-[78%] place-items-center rounded-full text-center">
              <div>
                <ShieldCheck
                  className="text-accent mx-auto size-14"
                  strokeWidth={1.5}
                  aria-hidden
                />
                <p className="mt-3 text-[1.5rem] font-[680] tracking-[-0.03em] [font-stretch:112%]">
                  Kairn Vérifié
                </p>
                <p className="text-fg-muted mt-1 text-[0.875rem]">Preuves à jour, contrôlées</p>
              </div>
            </div>
          </div>
          <div>
            <h2 id="proof-title" className="text-h1 max-w-[16ch]">
              La confiance, ça se montre.
            </h2>
            <p className="text-lead mt-6 max-w-[36rem]">
              Votre page de confiance publique affiche le badge et les preuves que vous choisissez
              de partager. Vos clients et donneurs d&apos;ordre la consultent sans vous solliciter.
              Vous la révoquez en un clic.
            </p>
          </div>
        </div>

        <ul className="mt-20 grid gap-5 md:grid-cols-3">
          {testimonials.map((s, i) => (
            <li key={s.slug} className={i === 1 ? "md:translate-y-8" : undefined}>
              <figure className="bg-surface-1 shadow-1 h-full rounded-[16px] p-6">
                <blockquote className="text-[1.0625rem] leading-relaxed">
                  « {s.testimonial!.quote} »
                </blockquote>
                <figcaption className="text-fg-muted mt-5 text-[0.875rem]">
                  {s.testimonial!.author} · {s.name}
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
        <p className="text-fg-subtle mt-12 text-[0.8125rem]">
          Témoignages fictifs. {legalNotices.fictionalData}
        </p>

        <div className="mt-16">
          <p className="text-fg-muted text-[0.9375rem]">
            Ils recommandent Kairn à leurs clients (prescripteurs fictifs)
          </p>
          <ul className="mt-5 flex flex-wrap gap-x-10 gap-y-4">
            {PRESCRIBERS.map((p) => (
              <li
                key={p}
                className="text-fg-subtle text-[1.0625rem] font-[640] tracking-[-0.02em] [font-stretch:90%]"
              >
                {p}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
