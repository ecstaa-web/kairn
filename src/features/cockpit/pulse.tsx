"use client";

import { motion } from "motion/react";
import { useId } from "react";
import { useMotionPreference } from "@/design-system/motion/preference";
import { duration, ease } from "@/design-system/motion/tokens";

type Point = { at: string; score: number | null };

const fmt = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  day: "numeric",
  month: "long",
});

/**
 * Pouls Kairn : la trajectoire du score, tracée de gauche à droite, avec un point vivant
 * au bout de la ligne (sa pulsation s'arrête en mouvement réduit).
 */
export function Pulse({ history, height = 120 }: { history: Point[]; height?: number }) {
  const { reduced } = useMotionPreference();
  const id = useId().replace(/:/g, "");
  const pts = history.filter((p): p is { at: string; score: number } => p.score !== null);
  if (pts.length < 2) {
    return (
      <p className="text-fg-muted text-[0.9375rem]">
        Le pouls apparaîtra après vos premières réponses : chaque progression y laisse sa trace.
      </p>
    );
  }
  const w = 480;
  const pad = 10;
  const t0 = new Date(pts[0]!.at).getTime();
  const t1 = new Date(pts.at(-1)!.at).getTime();
  const span = Math.max(1, t1 - t0);
  const min = Math.max(0, Math.min(...pts.map((p) => p.score)) - 10);
  const max = Math.min(100, Math.max(...pts.map((p) => p.score)) + 10);
  const x = (at: string) => pad + ((new Date(at).getTime() - t0) / span) * (w - pad * 2);
  const y = (s: number) => pad + (1 - (s - min) / Math.max(1, max - min)) * (height - pad * 2);
  // Courbe lissée (Catmull-Rom → Bézier), sans dépasser les points.
  const xy = pts.map((p) => [x(p.at), y(p.score)] as const);
  let d = `M${xy[0]![0]},${xy[0]![1]}`;
  for (let i = 0; i < xy.length - 1; i++) {
    const p0 = xy[i - 1] ?? xy[i]!;
    const p1 = xy[i]!;
    const p2 = xy[i + 1]!;
    const p3 = xy[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`;
  }
  const end = xy.at(-1)!;
  const first = pts[0]!;
  const last = pts.at(-1)!;
  const label = `Évolution du score : de ${first.score} le ${fmt.format(new Date(first.at))} à ${last.score} le ${fmt.format(new Date(last.at))}.`;

  return (
    <figure className="m-0">
      <svg
        viewBox={`0 0 ${w} ${height}`}
        className="h-auto w-full overflow-visible"
        role="img"
        aria-label={label}
      >
        <defs>
          <linearGradient id={`pulse-fill-${id}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <motion.path
          d={`${d} L${end[0]},${height} L${xy[0]![0]},${height} Z`}
          fill={`url(#pulse-fill-${id})`}
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: duration.slow, delay: 0.5 }}
        />
        <motion.path
          d={d}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={2.5}
          strokeLinecap="round"
          initial={reduced ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: duration.cinematic, ease: ease.outExpo }}
        />
        {xy.slice(0, -1).map(([cx, cy], i) => (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r={3}
            fill="var(--surface-1)"
            stroke="var(--accent)"
            strokeWidth={1.5}
          />
        ))}
        <circle cx={end[0]} cy={end[1]} r={5} fill="var(--accent)" />
        {!reduced ? (
          <circle
            cx={end[0]}
            cy={end[1]}
            r={5}
            fill="none"
            stroke="var(--accent)"
            strokeWidth={2}
            className="pulse-ring"
            style={{ transformOrigin: `${end[0]}px ${end[1]}px` }}
          />
        ) : null}
      </svg>
      <figcaption className="text-fg-subtle mt-2 flex justify-between text-[0.75rem]">
        <span>{fmt.format(new Date(first.at))}</span>
        <span>{fmt.format(new Date(last.at))}</span>
      </figcaption>
    </figure>
  );
}
