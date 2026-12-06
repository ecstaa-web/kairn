"use client";

import Link from "next/link";
import { motion, useScroll, useTransform } from "motion/react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/design-system/components/button";
import { CairnStage } from "@/features/marketing/three/cairn-stage";
import { useScrollProgress } from "@/features/marketing/use-scroll-progress";
import { useMotionPreference } from "@/design-system/motion/preference";
import { useT } from "@/i18n/client";

/**
 * Scène 1 : titre monumental révélé mot par mot (CSS, sans attendre le JavaScript), cairn 3D.
 * Au défilement, parallaxe en profondeur : le texte monte et s'efface, le halo glisse, le cairn reste.
 */
export function Hero() {
  const t = useT();
  const h = t.home.hero;
  const { reduced } = useMotionPreference();
  const { ref, progress } = useScrollProgress<HTMLElement>({ start: "top top", end: "bottom top" });
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const textY = useTransform(scrollYProgress, [0, 1], [0, -140]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const glowY = useTransform(scrollYProgress, [0, 1], [0, 220]);
  const stageY = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const stageScale = useTransform(scrollYProgress, [0, 1], [1, 1.12]);

  return (
    <section
      ref={ref}
      aria-labelledby="hero-title"
      className="relative isolate overflow-hidden pt-24 sm:pt-28"
    >
      <motion.div
        aria-hidden
        style={reduced ? undefined : { y: glowY }}
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[120vh] bg-[radial-gradient(60%_50%_at_70%_30%,var(--glow),transparent_70%)] opacity-70"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 -left-40 -z-10 size-[520px] rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--accent)_18%,transparent),transparent)] blur-2xl"
      />
      <div className="container-wide grid min-h-[calc(100svh-17rem)] items-center gap-6 lg:grid-cols-[1.15fr_1fr]">
        <motion.div
          style={reduced ? undefined : { y: textY, opacity: textOpacity }}
          className="relative z-10 py-6"
        >
          <h1 id="hero-title" className="text-display max-w-[11ch]">
            {h.title.map((w, i) => (
              <span
                key={w + i}
                className={`word-rise inline-block pr-[0.22em] ${i === 1 ? "text-sheen" : ""}`}
                style={{ animationDelay: `${60 + i * 90}ms` }}
              >
                {w}
              </span>
            ))}
          </h1>
          <p className="text-lead fade-up mt-7 max-w-[34rem]" style={{ animationDelay: "380ms" }}>
            {t.company.promise} {h.lead}
          </p>
          <div
            className="fade-up mt-10 flex flex-wrap items-center gap-4"
            style={{ animationDelay: "480ms" }}
          >
            <Button asChild size="lg" magnetic>
              <Link href="/diagnostic">{t.common.diagnosticCta}</Link>
            </Button>
            <Button asChild size="lg" variant="ghost">
              <Link href="#methode">{h.secondary}</Link>
            </Button>
          </div>
          <p
            className="fade-up text-fg-subtle mt-6 text-[0.875rem]"
            style={{ animationDelay: "560ms" }}
          >
            {h.note}
          </p>
        </motion.div>
        <motion.div style={reduced ? undefined : { y: stageY, scale: stageScale }}>
          <CairnStage progress={progress} className="mx-auto w-full max-w-[560px] lg:max-w-none" />
        </motion.div>
      </div>

      <div className="container-wide relative z-10 pb-10">
        <dl
          className="fade-up border-border bg-bg/60 grid grid-cols-2 overflow-hidden rounded-[22px] border backdrop-blur-xl md:grid-cols-4"
          style={{ animationDelay: "700ms" }}
        >
          {h.figures.map((f, i) => (
            <div
              key={f.label}
              className={`border-border flex flex-col-reverse gap-1 px-5 py-5 sm:px-7 ${i % 2 ? "border-l" : ""} ${i > 1 ? "border-t md:border-t-0" : ""} ${i === 2 ? "md:border-l" : ""}`}
            >
              <dt className="text-fg-muted text-[0.875rem]">{f.label}</dt>
              <dd className="text-[clamp(1.5rem,2.6vw,2.25rem)] leading-tight font-[680] tracking-[-0.04em] [font-stretch:112%]">
                {f.value}
              </dd>
            </div>
          ))}
        </dl>
        <a
          href="#methode"
          className="text-fg-subtle hover:text-fg mx-auto mt-6 flex w-fit flex-col items-center gap-1 text-[0.8125rem] transition-colors"
        >
          {h.scroll}
          <ChevronDown aria-hidden className="size-4 animate-bounce motion-reduce:animate-none" />
        </a>
      </div>
    </section>
  );
}
