"use client";

import { Marquee, ScrollWords } from "@/features/marketing/motion-kit";
import { useT } from "@/i18n/client";

/** Bandeau des sujets couverts, juste sous le héros. */
export function TopicsMarquee() {
  return (
    <div className="py-6">
      <Marquee items={useT().home.marquee} />
    </div>
  );
}

/** Phrase manifeste révélée mot à mot au défilement. */
export function Manifesto() {
  return (
    <section className="container-k py-[calc(var(--space-section)*0.5)]">
      <ScrollWords
        text={useT().home.manifesto}
        className="text-[clamp(1.75rem,4.2vw,3.5rem)] leading-[1.15] font-[640] tracking-[-0.035em] [font-stretch:108%]"
      />
    </section>
  );
}
