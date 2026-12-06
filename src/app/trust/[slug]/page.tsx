import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, CalendarCheck, FileCheck2, ShieldCheck } from "lucide-react";
import { getPublicTrustCenter } from "@/features/trust/service";
import { getSectors } from "@/content/load";
import { Logo } from "@/features/marketing/logo";
import { ScoreRing } from "@/design-system/components/score-ring";
import { Card } from "@/design-system/components/card";
import { StatusPill, healthFromScore, HEALTH_LABEL } from "@/design-system/components/status";
import { Disclaimer } from "@/design-system/components/disclaimer";

export const dynamic = "force-dynamic";

const long = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  day: "numeric",
  month: "long",
  year: "numeric",
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const t = await getPublicTrustCenter(slug);
  if (!t) return { title: "Page introuvable", robots: { index: false, follow: false } };
  return {
    title: `${t.name} · Page de confiance`,
    description: t.headline,
    robots: t.indexable ? { index: true, follow: false } : { index: false, follow: false },
  };
}

/** Page de confiance publique : uniquement ce que le dirigeant a choisi de montrer. */
export default async function PublicTrustPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const t = await getPublicTrustCenter(slug);
  if (!t) notFound();
  const sector = getSectors().find((s) => s.slug === t.sector)?.name ?? null;
  return (
    <main id="contenu" className="container-k max-w-[960px] py-10 md:py-16">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-fg-subtle text-[0.8125rem]">Page de confiance</p>
        {t.validated ? (
          <span className="bg-accent-soft text-accent inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[0.8125rem] font-[620]">
            <BadgeCheck aria-hidden className="size-4" />
            Kairn Vérifié
          </span>
        ) : (
          <span className="bg-surface-2 text-fg-muted inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[0.8125rem] font-[560]">
            <ShieldCheck aria-hidden className="size-4" />
            Auto-évaluation suivie avec Kairn
          </span>
        )}
      </header>

      <section className="mt-10 grid grid-cols-1 items-center gap-10 md:grid-cols-[1fr_auto]">
        <div>
          <h1 className="text-h1">{t.name}</h1>
          {sector ? <p className="text-fg-subtle mt-2">{sector}</p> : null}
          <p className="text-lead mt-5 max-w-[52ch]">{t.headline}</p>
          <p className="text-fg-muted mt-5 inline-flex items-center gap-2 text-[0.875rem]">
            <CalendarCheck aria-hidden className="size-4" />
            Mis à jour le {long.format(t.updatedAt)}
            {t.validated ? ` · audit validé le ${long.format(t.validated)}` : ""}
          </p>
        </div>
        {t.score ? (
          <div className="grid justify-items-center gap-3">
            <ScoreRing score={t.score.global} size={200} label="Score de conformité" />
            {t.score.level ? (
              <p className="text-fg-muted text-[0.875rem]">
                Palier : <strong className="text-fg font-[620]">{t.score.level}</strong>
              </p>
            ) : null}
          </div>
        ) : null}
      </section>

      {t.domains.length ? (
        <section aria-labelledby="domaines" className="mt-14 grid gap-4">
          <h2 id="domaines" className="text-h3">
            Par domaine
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {t.domains.map((d) => (
              <Card key={d.key} className="flex items-center justify-between gap-4 p-5 sm:p-5">
                <span className="font-[580]">{d.label}</span>
                <StatusPill
                  health={healthFromScore(d.score)}
                  className="shrink-0 whitespace-nowrap"
                >
                  {d.score} / 100 · {HEALTH_LABEL[healthFromScore(d.score)]}
                </StatusPill>
              </Card>
            ))}
          </div>
        </section>
      ) : null}

      {t.evidences.length || t.notes.length ? (
        <section aria-labelledby="garanties" className="mt-14 grid gap-4">
          <h2 id="garanties" className="text-h3">
            Ce que nous pouvons démontrer
          </h2>
          <Card className="divide-border divide-y p-0">
            {t.evidences.map((e) => (
              <div
                key={e.label + e.since.toISOString()}
                className="flex items-start gap-3 px-5 py-4"
              >
                <FileCheck2 aria-hidden className="text-ok mt-0.5 size-5 shrink-0" />
                <div>
                  <p className="font-[580]">{e.label}</p>
                  <p className="text-fg-subtle text-[0.8125rem]">
                    Justificatif déposé le {long.format(e.since)}
                    {e.validUntil ? `, valable jusqu'au ${long.format(e.validUntil)}` : ""} ·
                    communiqué sur demande
                  </p>
                </div>
              </div>
            ))}
            {t.notes.map((n) => (
              <div key={n.label} className="flex items-start gap-3 px-5 py-4">
                <ShieldCheck aria-hidden className="text-accent mt-0.5 size-5 shrink-0" />
                <div>
                  <p className="font-[580]">{n.label}</p>
                  {n.description ? (
                    <p className="text-fg-muted text-[0.875rem]">{n.description}</p>
                  ) : null}
                </div>
              </div>
            ))}
          </Card>
        </section>
      ) : null}

      <footer className="border-border mt-16 grid gap-3 border-t pt-6">
        <Disclaimer kind="decisionSupport" />
        <p className="text-fg-subtle text-[0.8125rem]">
          Score calculé par Kairn à partir des réponses et justificatifs de l&apos;entreprise. Ce
          n&apos;est pas une certification.
          {t.validated ? " Audit relu et validé par un consultant Kairn." : ""}
        </p>
        <Link
          href="/"
          className="mt-2 inline-flex w-fit opacity-80 hover:opacity-100"
          aria-label="Kairn"
        >
          <Logo className="scale-90" />
        </Link>
      </footer>
    </main>
  );
}
