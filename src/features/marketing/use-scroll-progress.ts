"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { useMotionPreference } from "@/design-system/motion/preference";

/**
 * Position « bord de l'élément / position dans la fenêtre », comme « top top » ou « center 60% ».
 * Le premier mot désigne le bord de l'élément (top, center, bottom), le second la position dans la
 * fenêtre (top, center, bottom ou un pourcentage de sa hauteur).
 */
function parse(spec: string, height: number, vh: number): number {
  const [edge = "top", pos = "top"] = spec.split(/\s+/);
  const e = edge === "center" ? height / 2 : edge === "bottom" ? height : 0;
  const v =
    pos === "center"
      ? vh / 2
      : pos === "bottom"
        ? vh
        : pos.endsWith("%")
          ? (vh * Number.parseFloat(pos)) / 100
          : 0;
  return e - v;
}

/** Progression (0 → 1) entre le point de départ et le point d'arrivée, pour un rectangle donné. */
export function progressFor(
  rectTop: number,
  height: number,
  vh: number,
  start: string,
  end: string,
): number {
  const s = rectTop + parse(start, height, vh);
  const e = rectTop + parse(end, height, vh);
  // s atteint 0 au point de départ, e au point d'arrivée ; leur écart est constant.
  const span = e - s;
  if (span <= 0) return s <= 0 ? 1 : 0;
  return Math.min(1, Math.max(0, -s / span));
}

/**
 * Progression du défilement à travers un élément, exposée en ref (sans re-rendu) et, si demandé, en
 * étapes discrètes. Implémentation native (scroll passif + rAF) : aucune bibliothèque chargée, y compris
 * sur mobile. Fonctionne aussi avec le défilement fluide (Lenis fait défiler la fenêtre).
 * En mouvement réduit, la progression vaut 1.
 */
export function useScrollProgress<T extends HTMLElement>(
  opts: { steps?: number; start?: string; end?: string; onUpdate?: (p: number) => void } = {},
): { ref: RefObject<T | null>; progress: RefObject<number>; step: number; reduced: boolean } {
  const ref = useRef<T | null>(null);
  const progress = useRef(0);
  const [step, setStep] = useState(0);
  const { reduced } = useMotionPreference();
  const { steps, start = "top top", end = "bottom bottom", onUpdate } = opts;
  const cb = useRef(onUpdate);
  useEffect(() => {
    cb.current = onUpdate;
  });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduced) {
      progress.current = 1;
      cb.current?.(1);
      return;
    }
    let raf = 0;
    let visible = true;
    const measure = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const p = progressFor(r.top, r.height, window.innerHeight, start, end);
      if (p === progress.current) return;
      progress.current = p;
      cb.current?.(p);
      if (steps) setStep(Math.min(steps - 1, Math.floor(p * steps)));
    };
    const schedule = () => {
      if (visible && !raf) raf = requestAnimationFrame(measure);
    };
    // Hors écran, aucune mesure : seul l'observateur reste actif.
    const io = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
      if (visible) schedule();
      else {
        const r = el.getBoundingClientRect();
        const p = r.top > 0 ? 0 : 1;
        if (p !== progress.current) {
          progress.current = p;
          cb.current?.(p);
          if (steps) setStep(p ? steps - 1 : 0);
        }
      }
    });
    io.observe(el);
    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    return () => {
      io.disconnect();
      if (raf > 0) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [reduced, steps, start, end]);

  return { ref, progress, step, reduced };
}
