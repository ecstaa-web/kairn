"use client";

import { useEffect, useRef } from "react";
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

  useEffect(() => {
    const el = ref.current;
    if (!el || !inView) return;
    if (reduced) {
      el.textContent = fmt(value);
      last.current = value;
      return;
    }
    const controls = animate(last.current, value, {
      duration: durationS,
      ease: ease.outExpo,
      onUpdate: (v) => {
        el.textContent = fmt(v);
      },
    });
    last.current = value;
    return () => controls.stop();
    // fmt est dérivé des props, stable pour une même valeur
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, inView, reduced, durationS]);

  return (
    <span ref={ref} className={className}>
      {fmt(reduced ? value : from)}
    </span>
  );
}
