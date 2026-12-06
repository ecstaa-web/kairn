"use client";

import { useEffect } from "react";
import { useMotionPreference } from "@/design-system/motion/preference";

/**
 * Défilement fluide (vitrine, desktop uniquement). Lenis n'est chargé qu'à la demande : au tactile
 * le défilement natif est meilleur et ne coûte rien. Désactivé en mouvement réduit.
 */
export function SmoothScroll() {
  const { reduced } = useMotionPreference();
  useEffect(() => {
    if (reduced || !matchMedia("(pointer: fine)").matches) return;
    let destroyed = false;
    let lenis: { destroy: () => void } | undefined;
    void import("lenis").then(({ default: Lenis }) => {
      if (destroyed) return;
      lenis = new Lenis({
        duration: 1.1,
        easing: (t) => 1 - Math.pow(1 - t, 4),
        smoothWheel: true,
        autoRaf: true,
      });
    });
    return () => {
      destroyed = true;
      lenis?.destroy();
    };
  }, [reduced]);
  return null;
}
