"use client";

import { useEffect, useRef } from "react";
import { Counter } from "@/design-system/components/counter";
import { useMotionPreference } from "@/design-system/motion/preference";
import type { Stat } from "@/content/load";

const LAYERS = [
  { words: ["Facture électronique", "e-reporting"], speed: -120, cls: "text-fg/[0.07]" },
  { words: ["Rançongiciel", "Hameçonnage"], speed: 80, cls: "text-crit/[0.10]" },
  { words: ["RGPD", "NIS2", "Amendes"], speed: -40, cls: "text-accent/[0.10]" },
];

function formatStat(s: Stat): (n: number) => string {
  return (n) => `${Math.round(n).toLocaleString("fr-FR")}${s.unit ? ` ${s.unit}` : ""}`;
}

/** Scène 2 : le problème. Les obligations s'empilent en parallaxe derrière des chiffres sourcés. */
export function Problem({ stats }: { stats: Stat[] }) {
  const root = useRef<HTMLElement>(null);
  const { reduced } = useMotionPreference();

  useEffect(() => {
    const el = root.current;
    // Parallaxe réservée aux grands écrans à pointeur fin ; GSAP n'est chargé que dans ce cas.
    if (!el || reduced || !matchMedia("(pointer: fine) and (min-width: 1024px)").matches) return;
    let revert: (() => void) | undefined;
    let cancelled = false;
    void Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
      ([{ gsap }, { ScrollTrigger }]) => {
        if (cancelled) return;
        gsap.registerPlugin(ScrollTrigger);
        const ctx = gsap.context(() => {
          el.querySelectorAll<HTMLElement>("[data-speed]").forEach((layer) => {
            gsap.fromTo(
              layer,
              { y: 0 },
              {
                y: Number(layer.dataset.speed),
                ease: "none",
                scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true },
              },
            );
          });
        }, el);
        revert = () => ctx.revert();
      },
    );
    return () => {
      cancelled = true;
      revert?.();
    };
  }, [reduced]);

  const shown = stats.filter((s) =>
    ["ransomware_sme_share", "assistance_requests", "gdpr_max_fine"].includes(s.key),
  );

  return (
    <section
      ref={root}
      aria-labelledby="problem-title"
      className="relative overflow-hidden py-[var(--space-section)]"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 flex flex-col justify-center gap-6 select-none"
      >
        {LAYERS.map((l, i) => (
          <div
            key={i}
            data-speed={l.speed}
            className={`flex gap-[6vw] text-[clamp(3rem,10vw,9rem)] font-[700] tracking-[-0.05em] whitespace-nowrap [font-stretch:120%] ${l.cls}`}
            style={{ marginLeft: `${i * -12}vw` }}
          >
            {[...l.words, ...l.words].map((w, j) => (
              <span key={j} data-word={w} className="before:content-[attr(data-word)]" />
            ))}
          </div>
        ))}
      </div>
      <div className="container-k relative">
        <h2 id="problem-title" className="text-h1 max-w-[16ch]">
          Les obligations s&apos;empilent. Les attaques aussi.
        </h2>
        <p className="text-lead mt-6 max-w-[38rem]">
          Une PME n&apos;a ni juriste ni responsable sécurité à temps plein. Pourtant, c&apos;est
          elle que visent les attaquants, et c&apos;est à elle que s&apos;appliquent les nouvelles
          règles.
        </p>
        <dl className="bg-border mt-16 grid gap-px overflow-hidden rounded-[var(--radius-scene)] sm:grid-cols-3">
          {shown.map((s) => (
            <div key={s.key} className="bg-bg/85 p-7 backdrop-blur-sm sm:p-9">
              <dt className="sr-only">{s.label}</dt>
              <dd>
                <span className="block text-[clamp(2.75rem,5vw,4.25rem)] leading-none font-[680] tracking-[-0.05em] [font-stretch:115%]">
                  <Counter value={s.value} durationS={1.2} format={formatStat(s)} />
                </span>
                <span className="text-fg-muted mt-4 block text-[0.9375rem] leading-relaxed">
                  {s.label}
                </span>
              </dd>
            </div>
          ))}
        </dl>
        <ol className="text-fg-subtle mt-6 grid gap-1 text-[0.8125rem]">
          {shown.map((s) => (
            <li key={s.key}>
              Source :{" "}
              <a
                href={s.url}
                className="hover:text-fg underline decoration-dotted underline-offset-2"
                rel="noopener noreferrer"
                target="_blank"
              >
                {s.source}
              </a>{" "}
              (publié le{" "}
              {new Date(s.publishedAt).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" })},
              relevé le{" "}
              {new Date(s.retrievedAt).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" })}).
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
