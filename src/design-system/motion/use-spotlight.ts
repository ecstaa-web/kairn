"use client";

import { useCallback, type PointerEvent } from "react";

/** Pose --mx/--my sur l'élément survolé (souris uniquement) pour l'effet de lumière. */
export function useSpotlight() {
  const onPointerMove = useCallback((e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
    el.style.setProperty("--spot-opacity", "1");
  }, []);
  const onPointerLeave = useCallback((e: PointerEvent<HTMLElement>) => {
    e.currentTarget.style.setProperty("--spot-opacity", "0");
  }, []);
  return { onPointerMove, onPointerLeave };
}
