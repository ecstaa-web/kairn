import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSector, getSectors } from "@/content/load";
import { Button } from "@/design-system/components/button";
import { ScoreRing } from "@/design-system/components/score-ring";
import { legalNotices } from "@/config/company";

export const dynamicParams = false;

export function generateStaticParams() {
  return getSectors().map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const s = getSector((await params).slug);
  return s ? { title: `${s.name} · Kairn`, description: s.lead } : {};
}

export default async function SectorPage({ params }: { params: Promise<{ slug: string }> }) {
  const sector = getSector((await params).slug);
  if (!sector) notFound();
  const others = getSectors().filter((s) => s.slug !== sector.slug);
  const { example: ex } = sector;

  return (
    <>
      <section
        className="relative isolate overflow-hidden pt-36 pb-24"
        aria-labelledby="sector-title"
      >
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 -z-10 h-[90vh] bg-[radial-gradient(55%_45%_at_80%_20%,var(--glow),transparent_70%)] opacity-70"
        />
        <div className="container-k">
          <nav aria-label="Fil d'Ariane" className="text-fg-muted text-[0.875rem]">
            <Link href="/secteurs" className="hover:text-fg">
              Secteurs
            </Link>{" "}
            <span aria-hidden>/</span> <span aria-current="page">{sector.name}</span>
          </nav>
          <h1
            id="sector-title"
            className="text-display mt-6 max-w-[14ch] text-[clamp(2.75rem,6vw+1rem,6.5rem)]"
          >
            {sector.title}
          </h1>
          <p className="text-lead mt-8 max-w-[38rem]">{sector.lead}</p>
          <div className="mt-10 flex flex-wrap gap-4">
            <Button asChild size="lg" magnetic>
              <Link href={`/diagnostic?secteur=${sector.slug}`}>Faire mon diagnostic gratuit</Link>
            </Button>
            <Button asChild size="lg" variant="ghost">
              <Link href="/offres">Voir les offres</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="py-[var(--space-section)]" aria-labelledby="stakes-title">
        <div className="container-k">
          <h2 id="stakes-title" className="text-h1 max-w-[16ch]">
            Ce qui compte pour vous.
          </h2>
          <ol className="mt-14 grid gap-5 md:grid-cols-3">
            {sector.stakes.map((st, i) => (
              <li key={st.title} className="bg-surface-1 shadow-1 rounded-[16px] p-7">
                <span className="text-accent text-[1.125rem] font-[680]">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="text-h3 mt-4">{st.title}</h3>
                <p className="text-fg-muted mt-3 leading-relaxed">{st.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="py-[var(--space-section)]" aria-labelledby="example-title">
        <div className="container-k">
          <div className="bg-surface-1 shadow-2 grid items-center gap-12 rounded-[28px] p-8 sm:p-12 lg:grid-cols-[1fr_auto_auto]">
            <div>
              <h2 id="example-title" className="text-h2">
                {ex.company}, {ex.headcount} salariés : de {ex.before} à {ex.after} en {ex.weeks}{" "}
                semaines.
              </h2>
              <p className="text-fg-muted mt-4 max-w-[30rem]">
                Un cas type, construit pour illustrer la progression d&apos;une entreprise de ce
                secteur avec Kairn. {legalNotices.fictionalData}
              </p>
            </div>
            <div className="text-center">
              <ScoreRing score={ex.before} size={150} stroke={10} label="Score avant" />
              <p className="text-fg-muted mt-2 text-[0.875rem]">Avant</p>
            </div>
            <div className="text-center">
              <ScoreRing score={ex.after} size={150} stroke={10} label="Score après" />
              <p className="text-fg-muted mt-2 text-[0.875rem]">Après {ex.weeks} semaines</p>
            </div>
          </div>
          {sector.testimonial ? (
            <figure className="mx-auto mt-20 max-w-[48rem] text-center">
              <blockquote className="text-[clamp(1.375rem,1.4vw+1rem,2rem)] leading-snug font-[560] tracking-[-0.02em]">
                « {sector.testimonial.quote} »
              </blockquote>
              <figcaption className="text-fg-muted mt-6">{sector.testimonial.author}</figcaption>
            </figure>
          ) : null}
        </div>
      </section>

      <section className="pb-[var(--space-section)]" aria-labelledby="others-title">
        <div className="container-k">
          <h2 id="others-title" className="text-h3">
            Autres secteurs
          </h2>
          <ul className="mt-6 flex flex-wrap gap-3">
            {others.map((o) => (
              <li key={o.slug}>
                <Link
                  href={`/secteurs/${o.slug}`}
                  className="bg-surface-1 shadow-1 hover:bg-surface-2 inline-flex rounded-full px-4 py-2 text-[0.9375rem]"
                >
                  {o.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
