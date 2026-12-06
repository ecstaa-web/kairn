import type { Metadata } from "next";
import Link from "next/link";
import { getSectors } from "@/content/load";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  title: "Secteurs · Kairn",
  description:
    "Kairn adapte l'audit de conformité aux enjeux de votre métier : BTP, cabinets comptables, industrie, commerce, santé, services.",
};

export default function SectorsPage() {
  const sectors = getSectors();
  return (
    <section
      className="container-k pt-36 pb-[var(--space-section)]"
      aria-labelledby="sectors-title"
    >
      <h1 id="sectors-title" className="text-h1 max-w-[16ch]">
        Votre métier, vos priorités.
      </h1>
      <p className="text-lead mt-6 max-w-[38rem]">
        Les mêmes obligations, mais pas les mêmes risques. Kairn ordonne votre plan d&apos;action
        selon les réalités de votre secteur.
      </p>
      <ul className="mt-16 grid gap-4 md:grid-cols-6">
        {sectors.map((s) => (
          <li
            key={s.slug}
            className={cn(s.priority === 1 ? "md:col-span-2" : "md:col-span-2 lg:col-span-2")}
          >
            <Link
              href={`/secteurs/${s.slug}`}
              className={cn(
                "group bg-surface-1 shadow-1 hover:shadow-2 flex h-full flex-col rounded-[16px] p-6 transition-[box-shadow,transform] duration-[var(--dur-normal)] hover:-translate-y-0.5",
                s.priority === 1 && "min-h-[260px] rounded-[28px] p-8",
              )}
            >
              <span className="text-accent text-[0.9375rem] font-[600]">{s.name}</span>
              <span
                className={cn(
                  "mt-3 leading-tight font-[640] tracking-[-0.025em]",
                  s.priority === 1 ? "text-[1.625rem]" : "text-[1.25rem]",
                )}
              >
                {s.title}
              </span>
              <span className="text-fg-muted group-hover:text-fg mt-auto pt-6 text-[0.9375rem]">
                Voir les enjeux du secteur
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
