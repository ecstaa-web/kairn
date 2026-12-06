"use client";

import { useEffect, useRef } from "react";
import { useMotionPreference } from "@/design-system/motion/preference";

/**
 * Halo discret qui suit le pointeur (souris fine uniquement). Le curseur natif reste affiché :
 * ce n'est jamais un remplacement, seulement un accompagnement.
 */
export function AmbientCursor() {
  const ref = useRef<HTMLDivElement>(null);
  const { reduced } = useMotionPreference();

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced || !matchMedia("(pointer: fine)").matches) return;
    let x = -100,
      y = -100,
      tx = -100,
      ty = -100,
      raf = 0;
    const move = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      const interactive = (e.target as Element | null)?.closest(
        "a, button, [role=button], input, select, textarea",
      );
      el.dataset.active = interactive ? "true" : "false";
      el.style.opacity = "1";
    };
    const loop = () => {
      x += (tx - x) * 0.2;
      y += (ty - y) * 0.2;
      el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
      raf = requestAnimationFrame(loop);
    };
    const leave = () => (el.style.opacity = "0");
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
    };
  }, [reduced]);

  return (
    <div
      ref={ref}
      aria-hidden
      data-active="false"
      className="pointer-events-none fixed top-0 left-0 z-[90] size-8 rounded-full opacity-0 mix-blend-difference shadow-[inset_0_0_0_1px_rgb(255_255_255/0.55)] transition-[width,height,opacity,background-color] duration-200 data-[active=true]:size-12 data-[active=true]:bg-white/10 max-md:hidden"
    />
  );
}
