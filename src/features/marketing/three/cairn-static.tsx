/**
 * Repli statique du cairn (SVG) : rendu côté serveur, affiché tant que la 3D n'est pas prête,
 * et définitivement si WebGL est indisponible, l'appareil modeste ou le mouvement réduit.
 */
const STONES = [
  { cx: 200, cy: 318, rx: 150, ry: 44, hue: "var(--surface-3)" },
  {
    cx: 208,
    cy: 246,
    rx: 118,
    ry: 38,
    hue: "color-mix(in oklab, var(--surface-3) 70%, var(--accent))",
  },
  {
    cx: 194,
    cy: 182,
    rx: 92,
    ry: 32,
    hue: "color-mix(in oklab, var(--surface-3) 45%, var(--accent))",
  },
  {
    cx: 204,
    cy: 126,
    rx: 66,
    ry: 26,
    hue: "color-mix(in oklab, var(--surface-3) 25%, var(--accent))",
  },
  { cx: 200, cy: 78, rx: 42, ry: 20, hue: "var(--accent)" },
];

export function CairnStatic({
  className,
  idPrefix = "cairn",
  decorative = false,
}: {
  className?: string;
  idPrefix?: string;
  decorative?: boolean;
}) {
  const glow = `${idPrefix}-glow`;
  const sheen = `${idPrefix}-sheen`;
  return (
    <svg
      viewBox="0 0 400 400"
      className={className}
      {...(decorative
        ? { "aria-hidden": true }
        : { role: "img", "aria-label": "Un cairn de pierres de verre empilées, symbole de Kairn" })}
    >
      <defs>
        <radialGradient id={glow} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.35" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={sheen} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="white" stopOpacity="0.35" />
          <stop offset="45%" stopColor="white" stopOpacity="0.04" />
          <stop offset="100%" stopColor="white" stopOpacity="0" />
        </linearGradient>
      </defs>
      <circle cx="200" cy="200" r="190" fill={`url(#${glow})`} />
      <ellipse cx="200" cy="362" rx="160" ry="14" fill="black" opacity="0.35" />
      {STONES.map((s, i) => (
        <g key={i}>
          <ellipse cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} fill={s.hue} opacity="0.92" />
          <ellipse cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} fill={`url(#${sheen})`} />
          <ellipse
            cx={s.cx}
            cy={s.cy}
            rx={s.rx}
            ry={s.ry}
            fill="none"
            stroke="white"
            strokeOpacity="0.14"
          />
        </g>
      ))}
    </svg>
  );
}
