"use client";

import { BadgeCheck, FileText, Link2 } from "lucide-react";
import { HorizontalGallery } from "@/features/marketing/motion-kit";
import { AppFrame, MockFix, MockMeasure, MockProve } from "@/features/marketing/mockups";
import { ScoreRing } from "@/design-system/components/score-ring";
import { useT } from "@/i18n/client";

function MockReport() {
  const t = useT();
  return (
    <AppFrame title={t.home.gallery.items[3]!.title}>
      <div className="grid gap-2.5">
        {t.home.product.pages.map((p, i) => (
          <div key={p} className="bg-surface-2 flex items-center gap-3 rounded-[12px] px-3.5 py-3">
            <FileText className="text-accent size-4 shrink-0" aria-hidden />
            <span className="flex-1 text-[0.9375rem]">{p}</span>
            <span className="text-fg-subtle text-[0.8125rem]">{["PDF", "PDF", "CSV"][i]}</span>
          </div>
        ))}
        <div className="bg-accent-soft flex items-center gap-2 rounded-[12px] px-3.5 py-3 text-[0.875rem] font-[580]">
          <Link2 className="text-accent size-4" aria-hidden />
          kairn.app/r/••••••
        </div>
      </div>
    </AppFrame>
  );
}

function MockTrust() {
  const t = useT();
  return (
    <AppFrame title={t.home.gallery.items[4]!.title}>
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-[1.25rem] font-[660] tracking-[-0.03em]">Mécanova Industrie</p>
          <p className="text-accent mt-1 inline-flex items-center gap-1.5 text-[0.8125rem] font-[620]">
            <BadgeCheck className="size-4" aria-hidden />
            {t.home.proof.badge}
          </p>
        </div>
        <ScoreRing score={78} size={96} stroke={8} />
      </div>
      <ul className="mt-5 grid gap-2 text-[0.875rem]">
        {t.home.proof.points.map((p) => (
          <li key={p} className="bg-surface-2 rounded-[10px] px-3 py-2.5">
            {p}
          </li>
        ))}
      </ul>
    </AppFrame>
  );
}

const VISUALS = [MockMeasure, MockFix, MockProve, MockReport, MockTrust];

/** Scène « écrans » : galerie horizontale épinglée, une mission par écran. Maquettes fictives. */
export function Gallery() {
  const g = useT().home.gallery;
  const header = (
    <div className="container-wide">
      <h2 className="text-h1 max-w-[18ch]">{g.title}</h2>
      <p className="text-lead mt-5 max-w-[36rem]">{g.lead}</p>
    </div>
  );
  return (
    <section aria-label={g.title} className="py-[calc(var(--space-section)/2)]">
      <HorizontalGallery header={header} count={VISUALS.length} label={g.title}>
        {g.items.map((item, i) => {
          const V = VISUALS[i]!;
          return (
            <article key={item.title} className="w-[min(82vw,440px)] shrink-0 snap-start">
              <div aria-hidden className="pointer-events-none">
                <V />
              </div>
              <p className="text-accent mt-5 text-[0.875rem] font-[620] tabular-nums">0{i + 1}</p>
              <h3 className="mt-1 text-[1.375rem] font-[650] tracking-[-0.025em]">{item.title}</h3>
              <p className="text-fg-muted mt-1.5">{item.text}</p>
            </article>
          );
        })}
      </HorizontalGallery>
    </section>
  );
}
