"use client";

import { Check, ShieldCheck } from "lucide-react";
import type { Sector } from "@/content/load";
import { Marquee, Parallax, Reveal, TiltCard } from "@/features/marketing/motion-kit";
import { useT } from "@/i18n/client";

const PRESCRIBERS = [
  "Cabinet Exemple & Associés",
  "Réseau Conseil Atlantique",
  "Expertise Nord Partenaires",
  "Union des Artisans du Sud",
  "Groupement Exemple Est",
  "Atelier Conseil Exemple",
];

/** Scène 6 : la preuve. Badge, témoignages et prescripteurs sont fictifs et le disent. */
export function Proof({ sectors }: { sectors: Sector[] }) {
  const t = useT();
  const p = t.home.proof;
  const testimonials = sectors.filter((s) => s.testimonial).slice(0, 3);
  return (
    <section aria-labelledby="proof-title" className="py-[var(--space-section)]">
      <div className="container-k">
        <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.2fr]">
          <Parallax speed={40}>
            <TiltCard className="relative mx-auto grid aspect-square w-full max-w-[360px] place-items-center rounded-full">
              <div
                aria-hidden
                className="absolute inset-0 rounded-full bg-[radial-gradient(closest-side,var(--glow),transparent)]"
              />
              <div
                aria-hidden
                className="border-accent/30 absolute inset-[6%] animate-[spin_24s_linear_infinite] rounded-full border border-dashed motion-reduce:animate-none"
              />
              <div className="glass relative grid size-[74%] place-items-center rounded-full text-center">
                <div>
                  <ShieldCheck
                    className="text-accent mx-auto size-14"
                    strokeWidth={1.5}
                    aria-hidden
                  />
                  <p className="mt-3 text-[1.5rem] font-[680] tracking-[-0.03em] [font-stretch:112%]">
                    {p.badge}
                  </p>
                  <p className="text-fg-muted mt-1 text-[0.875rem]">{p.badgeSub}</p>
                </div>
              </div>
            </TiltCard>
          </Parallax>
          <Reveal>
            <h2 id="proof-title" className="text-h1 max-w-[16ch]">
              {p.title}
            </h2>
            <p className="text-lead mt-6 max-w-[36rem]">{p.lead}</p>
            <ul className="mt-8 grid gap-3">
              {p.points.map((pt) => (
                <li key={pt} className="flex items-center gap-3 text-[1rem]">
                  <span className="bg-accent-soft text-accent grid size-7 shrink-0 place-items-center rounded-full">
                    <Check className="size-4" aria-hidden />
                  </span>
                  {pt}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        <ul className="mt-20 grid gap-5 md:grid-cols-3">
          {testimonials.map((s, i) => (
            <li key={s.slug} className={i === 1 ? "md:translate-y-8" : undefined}>
              <Reveal delay={i * 0.1} className="h-full">
                <TiltCard className="h-full rounded-[16px]">
                  <figure className="bg-surface-1 shadow-1 h-full rounded-[16px] p-6">
                    <blockquote className="text-[1.0625rem] leading-relaxed">
                      “{s.testimonial!.quote}”
                    </blockquote>
                    <figcaption className="text-fg-muted mt-5 text-[0.875rem]">
                      {s.testimonial!.author} · {s.name}
                    </figcaption>
                  </figure>
                </TiltCard>
              </Reveal>
            </li>
          ))}
        </ul>
        <p className="text-fg-subtle mt-12 text-[0.8125rem]">
          {p.fictional} {t.notices.fictionalData}
        </p>
      </div>

      <div className="mt-14">
        <p className="container-k text-fg-muted text-[0.9375rem]">{p.partners}</p>
        <Marquee items={PRESCRIBERS} className="mt-5" />
      </div>
    </section>
  );
}
