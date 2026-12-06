"use client";

import { useEffect } from "react";
import { useMotionPreference } from "@/design-system/motion/preference";

type LenisLike = {
  destroy: () => void;
  scrollTo: (target: number | string | HTMLElement, opts?: { duration?: number }) => void;
};
let instance: LenisLike | undefined;

/** Remonte en haut de page en glissant (Lenis si actif, sinon défilement natif fluide). */
export function scrollToTop() {
  const reduced =
    document.documentElement.dataset.motion === "reduced" ||
    matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (instance && !reduced) instance.scrollTo(0, { duration: 1.6 });
  else window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
}

/**
 * Défilement fluide « qui coule » (vitrine, souris et pavé tactile) : interpolation douce plutôt
 * qu'une durée fixe, ancres internes glissées. Au tactile, le défilement natif reste le meilleur.
 * Lenis n'est chargé qu'à la demande et désactivé en mouvement réduit.
 */
export function SmoothScroll() {
  const { reduced } = useMotionPreference();
  useEffect(() => {
    if (reduced || !matchMedia("(pointer: fine)").matches) return;
    let destroyed = false;
    void import("lenis").then(({ default: Lenis }) => {
      if (destroyed) return;
      instance = new Lenis({
        lerp: 0.075,
        wheelMultiplier: 0.9,
        smoothWheel: true,
        anchors: { offset: -80 },
        autoRaf: true,
      });
    });
    return () => {
      destroyed = true;
      instance?.destroy();
      instance = undefined;
    };
  }, [reduced]);
  return null;
}
