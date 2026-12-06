"use client";

import { useRef, type ReactNode } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { cn } from "@/lib/cn";
import { useMotionPreference } from "@/design-system/motion/preference";

/*
 * Briques de mouvement de la vitrine. Uniquement `transform` et `opacity` (composités par le GPU),
 * calculés à partir du défilement par `motion` ; tout est neutralisé en mouvement réduit.
 */

/** Décale son contenu à une vitesse différente du défilement (profondeur). `speed` en pixels. */
export function Parallax({
  speed = 60,
  className,
  children,
}: {
  speed?: number;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { reduced } = useMotionPreference();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [speed, -speed]);
  return (
    <motion.div ref={ref} style={reduced ? undefined : { y }} className={className}>
      {children}
    </motion.div>
  );
}

/** Apparition en fondu montant, une fois, quand l'élément entre dans la fenêtre. */
export function Reveal({
  delay = 0,
  y = 36,
  className,
  children,
}: {
  delay?: number;
  y?: number;
  className?: string;
  children: ReactNode;
}) {
  const { reduced } = useMotionPreference();
  if (reduced) return <div className={className}>{children}</div>;
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-12% 0px" }}
      transition={{ duration: 0.9, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function Word({
  word,
  range,
  progress,
}: {
  word: string;
  range: [number, number];
  progress: MotionValue<number>;
}) {
  // 0,5 au minimum : le texte encore « éteint » garde un contraste ≥ 3:1 (gros texte, WCAG 1.4.3).
  const opacity = useTransform(progress, range, [0.5, 1]);
  return (
    <motion.span style={{ opacity }} className="inline-block pr-[0.25em]">
      {word}
    </motion.span>
  );
}

/** Phrase révélée mot à mot au rythme du défilement (lecture guidée). Lisible en entier sans JS. */
export function ScrollWords({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const { reduced } = useMotionPreference();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "end 45%"] });
  const words = text.split(/\s+/);
  if (reduced) return <p className={className}>{text}</p>;
  return (
    <p ref={ref} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {words.map((w, i) => (
          <Word
            key={i}
            word={w}
            progress={scrollYProgress}
            range={[i / words.length, (i + 1) / words.length]}
          />
        ))}
      </span>
    </p>
  );
}

/** Bandeau défilant sans fin (pause au survol). En mouvement réduit : simple liste qui passe à la ligne. */
export function Marquee({ items, className }: { items: string[]; className?: string }) {
  return (
    <div
      className={cn(
        "marquee relative overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]",
        className,
      )}
    >
      <ul className="sr-only">
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
      <div aria-hidden className="marquee-track flex w-max gap-3">
        {[...items, ...items].map((item, i) => (
          <span
            key={i}
            className="bg-surface-1 shadow-1 text-fg-muted inline-flex items-center gap-2.5 rounded-full px-5 py-2.5 text-[0.9375rem] font-[560] whitespace-nowrap"
          >
            <span className="bg-accent size-1.5 rounded-full" />
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Carte en léger relief qui suit le pointeur (souris uniquement), avec un reflet. */
export function TiltCard({ className, children }: { className?: string; children: ReactNode }) {
  const { reduced } = useMotionPreference();
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const rx = useSpring(useTransform(my, [0, 1], [5, -5]), { stiffness: 220, damping: 22 });
  const ry = useSpring(useTransform(mx, [0, 1], [-6, 6]), { stiffness: 220, damping: 22 });
  const gx = useTransform(mx, (v) => `${v * 100}%`);
  const gy = useTransform(my, (v) => `${v * 100}%`);
  const sheen = useMotionTemplate`radial-gradient(420px circle at ${gx} ${gy}, color-mix(in oklab, var(--accent) 14%, transparent), transparent 60%)`;
  if (reduced) return <div className={className}>{children}</div>;
  return (
    <motion.div
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        mx.set((e.clientX - r.left) / r.width);
        my.set((e.clientY - r.top) / r.height);
      }}
      onPointerLeave={() => {
        mx.set(0.5);
        my.set(0.5);
      }}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 1100 }}
      className={cn("relative", className)}
    >
      {children}
      <motion.div
        aria-hidden
        style={{ background: sheen }}
        className="pointer-events-none absolute inset-0 rounded-[inherit]"
      />
    </motion.div>
  );
}

/** Zoom au défilement : l'élément grandit de 86 % à 100 % en entrant (effet « vitrine » d'Apple). */
export function ZoomOnScroll({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const { reduced } = useMotionPreference();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 25%"] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.86, 1]);
  const opacity = useTransform(scrollYProgress, [0, 0.5], [0.3, 1]);
  return (
    <motion.div
      ref={ref}
      style={reduced ? undefined : { scale, opacity }}
      className={cn("origin-top", className)}
    >
      {children}
    </motion.div>
  );
}

/**
 * Galerie horizontale épinglée : la section reste à l'écran pendant que les cartes défilent de droite
 * à gauche au rythme du défilement vertical. Sur mobile et en mouvement réduit : défilement latéral natif.
 */
export function HorizontalGallery({
  header,
  children,
  count,
  label,
}: {
  header: ReactNode;
  children: ReactNode;
  count: number;
  /** Nom de la zone défilante, annoncé quand elle reçoit le focus clavier. */
  label: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { reduced } = useMotionPreference();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const x = useTransform(
    scrollYProgress,
    [0, 1],
    ["0%", `-${Math.max(0, count - 2.2) * (100 / count)}%`],
  );
  return (
    <>
      <div className={cn(reduced ? "" : "lg:hidden")}>
        {header}
        <div
          role="region"
          aria-label={label}
          tabIndex={0}
          className="container-wide focus-visible:outline-accent mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4"
        >
          {children}
        </div>
      </div>
      {reduced ? null : (
        <div ref={ref} className="relative hidden lg:block" style={{ height: `${count * 55}vh` }}>
          <div className="sticky top-0 flex h-svh flex-col justify-center overflow-hidden">
            {header}
            <motion.div style={{ x }} className="container-wide mt-12 flex w-max gap-6">
              {children}
            </motion.div>
          </div>
        </div>
      )}
    </>
  );
}

/** Déplacement continu lié au défilement d'une section (titres qui s'estompent, halos qui glissent). */
export function useSectionScroll<T extends HTMLElement>(
  offset: ["start start", "end start"] | ["start end", "end start"] = ["start start", "end start"],
) {
  const ref = useRef<T>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset });
  return { ref, progress: scrollYProgress };
}
