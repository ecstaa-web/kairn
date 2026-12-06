import { cn } from "@/lib/cn";

/**
 * Graphiques du pilotage : une seule série, une seule teinte (l'accent), barres fines arrondies
 * côté données, 2 px d'écart, valeur au survol ou au focus, et un tableau équivalent.
 * Le texte reste dans les encres de texte ; seule la barre porte la couleur.
 */

type Point = { key: string; label: string; value: number; display: string };

/** Évolution dans le temps (colonnes), dernière valeur étiquetée directement. */
export function ColumnChart({
  title,
  points,
  height = 180,
}: {
  title: string;
  points: readonly Point[];
  height?: number;
}) {
  const max = Math.max(1, ...points.map((p) => p.value));
  const last = points.at(-1);
  return (
    <figure className="grid gap-3">
      <figcaption className="sr-only">{title}</figcaption>
      <div
        className="border-border relative flex items-end gap-[2px] border-b"
        style={{ height }}
        role="list"
        aria-label={title}
      >
        {points.map((p) => {
          const h = p.value ? Math.max(2, (p.value / max) * (height - 28)) : 0;
          return (
            <div
              key={p.key}
              role="listitem"
              tabIndex={0}
              aria-label={`${p.label} : ${p.display}`}
              className="group relative flex h-full flex-1 items-end justify-center outline-none"
            >
              <span
                className={cn(
                  "bg-accent w-full max-w-[28px] rounded-t-[4px] transition-opacity",
                  "group-hover:opacity-80 group-focus-visible:opacity-80",
                )}
                style={{ height: h }}
              />
              <span
                role="tooltip"
                className="bg-surface-3 shadow-2 text-fg pointer-events-none absolute bottom-full z-10 mb-1 hidden rounded-[8px] px-2 py-1 text-[0.75rem] whitespace-nowrap tabular-nums group-hover:block group-focus-visible:block"
              >
                {p.label} · <strong className="font-[620]">{p.display}</strong>
              </span>
            </div>
          );
        })}
        {last ? (
          <span className="text-fg absolute top-0 right-0 text-[0.8125rem] font-[620] tabular-nums">
            {last.display}
          </span>
        ) : null}
      </div>
      <div className="text-fg-subtle flex justify-between text-[0.75rem]">
        <span>{points[0]?.label}</span>
        <span>{last?.label}</span>
      </div>
      <DataTable title={title} points={points} />
    </figure>
  );
}

/** Comparaison de grandeurs (barres horizontales), libellé et valeur toujours visibles. */
export function BarList({
  title,
  points,
  max: forcedMax,
}: {
  title: string;
  points: readonly (Point & { note?: string })[];
  max?: number;
}) {
  const max = Math.max(1, forcedMax ?? 0, ...points.map((p) => p.value));
  return (
    <figure className="grid gap-3">
      <figcaption className="sr-only">{title}</figcaption>
      <ul className="grid gap-3" aria-label={title}>
        {points.map((p) => (
          <li key={p.key} className="grid gap-1.5">
            <div className="flex items-baseline justify-between gap-3 text-[0.875rem]">
              <span className="truncate">{p.label}</span>
              <span className="text-fg shrink-0 font-[620] tabular-nums">
                {p.display}
                {p.note ? <span className="text-fg-subtle ml-2 font-normal">{p.note}</span> : null}
              </span>
            </div>
            <div className="bg-surface-2 h-2 overflow-hidden rounded-full" aria-hidden>
              <div
                className="bg-accent h-full rounded-r-[4px]"
                style={{ width: `${(p.value / max) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </figure>
  );
}

function DataTable({ title, points }: { title: string; points: readonly Point[] }) {
  return (
    <details className="text-[0.8125rem]">
      <summary className="text-fg-muted hover:text-fg cursor-pointer select-none">
        Voir les données
      </summary>
      <table className="mt-2 w-full">
        <caption className="sr-only">{title}</caption>
        <thead>
          <tr className="text-fg-subtle text-left">
            <th className="py-1 font-[560]">Période</th>
            <th className="py-1 text-right font-[560]">Valeur</th>
          </tr>
        </thead>
        <tbody>
          {points.map((p) => (
            <tr key={p.key} className="border-border border-t">
              <td className="py-1">{p.label}</td>
              <td className="py-1 text-right tabular-nums">{p.display}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
