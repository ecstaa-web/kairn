"use client";

import { motion } from "motion/react";
import { Bell, CalendarClock, FileText, Flame, Gauge, TriangleAlert } from "lucide-react";
import { ScoreRing } from "@/design-system/components/score-ring";
import { DomainCairn } from "@/design-system/components/domain-cairn";
import { StatusPill } from "@/design-system/components/status";
import { AppFrame } from "@/features/marketing/mockups";
import { useMotionPreference } from "@/design-system/motion/preference";
import { Parallax, TiltCard, ZoomOnScroll } from "@/features/marketing/motion-kit";
import { useT } from "@/i18n/client";

const reveal = (reduced: boolean, delay = 0) =>
  reduced
    ? {}
    : {
        initial: { opacity: 0, y: 40 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, margin: "-15% 0px" },
        transition: { duration: 0.8, delay, ease: [0.16, 1, 0.3, 1] as const },
      };

const PAGE_LINES = [
  [72, 90, 60, 84],
  [88, 64, 76, 52],
  [58, 80, 70, 66],
];
const CHIP_ICONS = [Gauge, CalendarClock, Bell];

/** Scène 5 : le produit en action. Maquettes illustratives, données fictives. */
export function Product() {
  const { reduced } = useMotionPreference();
  const t = useT();
  const pr = t.home.product;
  const d = t.home.domains;
  const PAGES = pr.pages.map((title, i) => ({ t: title, lines: PAGE_LINES[i]! }));
  return (
    <section aria-labelledby="product-title" className="py-[var(--space-section)]">
      <div className="container-wide">
        <h2 id="product-title" className="text-h1 max-w-[18ch]">
          {pr.title}
        </h2>
        <p className="text-lead mt-6 max-w-[38rem]">{pr.lead}</p>

        <ZoomOnScroll className="relative mt-14">
          <Parallax
            speed={50}
            className="pointer-events-none absolute -top-6 right-[4%] z-10 hidden lg:block"
          >
            <div
              className="glass shadow-3 flex items-center gap-3 rounded-[16px] px-4 py-3"
              aria-hidden
            >
              <TriangleAlert className="text-warn size-5" />
              <span className="text-[0.875rem] font-[600]">{pr.float.alert}</span>
            </div>
          </Parallax>
          <Parallax
            speed={90}
            className="pointer-events-none absolute -bottom-8 left-[38%] z-10 hidden lg:block"
          >
            <div
              className="glass shadow-3 flex items-center gap-3 rounded-[16px] px-4 py-3"
              aria-hidden
            >
              <Flame className="text-accent size-5" />
              <span className="text-[0.875rem] font-[600]">{pr.float.streak}</span>
            </div>
          </Parallax>
          <div className="grid gap-5 lg:grid-cols-12">
            <motion.div {...reveal(reduced)} className="lg:col-span-7">
              <TiltCard className="h-full rounded-[22px]">
                <AppFrame title={pr.cockpit} className="h-full">
                  <div className="grid items-center gap-6 sm:grid-cols-[auto_1fr]">
                    <ScoreRing score={74} size={148} stroke={10} delta={4} />
                    <DomainCairn
                      domains={[
                        { key: "einvoicing", label: d.einvoicing, score: 82 },
                        { key: "cyber", label: d.cyber, score: 68 },
                        { key: "gdpr", label: d.gdpr, score: 79 },
                        { key: "nis2", label: d.nis2, score: 55 },
                      ]}
                    />
                  </div>
                  <div className="mt-6 grid gap-2 sm:grid-cols-3">
                    {pr.chips
                      .map((label, i) => ({ I: CHIP_ICONS[i]!, t: label }))
                      .map(({ I, t }) => (
                        <div
                          key={t}
                          className="bg-surface-2 flex items-center gap-2.5 rounded-[12px] px-3.5 py-3 text-[0.875rem]"
                        >
                          <I className="text-accent size-4 shrink-0" aria-hidden />
                          {t}
                        </div>
                      ))}
                  </div>
                </AppFrame>
              </TiltCard>
            </motion.div>

            <motion.div {...reveal(reduced, 0.1)} className="lg:col-span-5">
              <TiltCard className="h-full rounded-[22px]">
                <AppFrame title={pr.kanban} className="h-full">
                  <div className="grid grid-cols-3 gap-2.5 text-[0.8125rem]">
                    {pr.columns.map((col) => (
                      <div key={col.c} className="bg-surface-2 rounded-[12px] p-2">
                        <p className="text-fg-muted px-1 pb-2 font-[600]">{col.c}</p>
                        <div className="grid gap-2">
                          {col.items.map((it) => (
                            <div
                              key={it}
                              className="bg-surface-1 shadow-1 rounded-[10px] p-2.5 leading-snug"
                            >
                              {it}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                  <StatusPill health="ok" className="mt-4">
                    {pr.done}
                  </StatusPill>
                </AppFrame>
              </TiltCard>
            </motion.div>
          </div>
        </ZoomOnScroll>

        <div className="mt-5">
          <div>
            <div className="bg-surface-1 shadow-2 relative overflow-hidden rounded-[28px] px-6 py-12 sm:px-12">
              <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.4fr]">
                <div>
                  <FileText className="text-accent size-7" aria-hidden />
                  <h3 className="text-h2 mt-4">{pr.reportTitle}</h3>
                  <p className="text-fg-muted mt-4 max-w-[30rem]">{pr.reportText}</p>
                </div>
                <div
                  className="flex justify-center gap-3 [perspective:1400px] sm:gap-5"
                  aria-hidden
                >
                  {PAGES.map((p, i) => (
                    <motion.div
                      key={p.t}
                      initial={reduced ? false : { rotateY: -70, x: -60 * i, opacity: 0 }}
                      whileInView={{ rotateY: 0, x: 0, opacity: 1 }}
                      viewport={{ once: true, margin: "-20% 0px" }}
                      transition={{ duration: 0.9, delay: 0.15 * i, ease: [0.16, 1, 0.3, 1] }}
                      style={{ transformOrigin: "left center" }}
                      className="shadow-3 aspect-[1/1.414] w-[30%] max-w-[180px] rounded-[10px] bg-[#FBFBFD] p-3 sm:p-4"
                    >
                      <p className="text-[0.625rem] font-[650] text-[#0B0C12] sm:text-[0.75rem]">
                        {p.t}
                      </p>
                      <div className="mt-2 h-1.5 w-8 rounded-full bg-[#4F46E5]" />
                      <div className="mt-3 grid gap-1.5">
                        {p.lines.map((w, j) => (
                          <div
                            key={j}
                            className="h-1.5 rounded-full bg-[#DADCE5]"
                            style={{ width: `${w}%` }}
                          />
                        ))}
                      </div>
                      {i === 0 ? (
                        <div className="mx-auto mt-4 size-10 rounded-full border-[5px] border-[#4F46E5] border-r-[#DADCE5] sm:size-14" />
                      ) : null}
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
