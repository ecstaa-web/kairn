"use client";

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";

// useLayoutEffect côté client uniquement (pas d'avertissement au rendu serveur).
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const noopSubscribe = () => () => {};
import { animate, useInView } from "motion/react";
import { useMotionPreference } from "@/design-system/motion/preference";
import { duration, ease } from "@/design-system/motion/tokens";

/** Nombre qui s'incrémente jusqu'à sa valeur quand il devient visible. */
export function Counter({
  value,
  from = 0,
  decimals = 0,
  durationS = duration.slow,
  format,
  className,
}: {
  value: number;
  from?: number;
  decimals?: number;
  durationS?: number;
  format?: (n: number) => string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  const { reduced } = useMotionPreference();
  const last = useRef(from);
  const fmt =
    format ??
    ((n: number) =>
      n.toLocaleString("fr-FR", {
        maximumFractionDigits: decimals,
        minimumFractionDigits: decimals,
      }));

  // Le serveur rend la valeur finale (lisible sans JavaScript). Au montage, si le nombre n'est
  // pas encore visible, il repart de « from » avant le premier affichage, puis s'anime à l'arrivée.
  const primed = useRef(false);
  // Vrai si le composant est né de l'hydratation (HTML serveur déjà affiché), faux s'il est monté côté client.
  const hydrating = useSyncExternalStore(
    noopSubscribe,
    () => false,
    () => true,
  );
  const bornFromServer = useRef(hydrating);
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el || primed.current || reduced) return;
    primed.current = true;
    const r = el.getBoundingClientRect();
    const offscreen = r.top > window.innerHeight * 0.9 || r.bottom < 0;
    // Hors écran, ou monté côté client (avant tout affichage) : on part de « from » pour animer.
    if (offscreen || !bornFromServer.current) {
      el.textContent = fmt(from);
      last.current = from;
    } else {
      last.current = value;
    }
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || !inView) return;
    if (reduced) {
      el.textContent = fmt(value);
      last.current = value;
      return;
    }
    if (last.current === value) {
      el.textContent = fmt(value);
      return;
    }
    // La valeur courante est suivie pendant l'animation : si l'effet est rejoué (mode strict,
    // changement de valeur), l'animation repart de là où elle en était, jamais d'une valeur figée.
    const controls = animate(last.current, value, {
      duration: durationS,
      ease: ease.outExpo,
      onUpdate: (v) => {
        last.current = v;
        el.textContent = fmt(v);
      },
      onComplete: () => {
        last.current = value;
      },
    });
    return () => controls.stop();
    // fmt est dérivé des props, stable pour une même valeur
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, inView, reduced, durationS]);

  return (
    <span ref={ref} className={className}>
      {fmt(value)}
    </span>
  );
}
