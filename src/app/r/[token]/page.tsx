import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FileDown, Info } from "lucide-react";
import { resolveSharedReport } from "@/features/reports/share";
import type { ReportData } from "@/features/reports/data";
import { Logo } from "@/features/marketing/logo";
import { ScoreRing } from "@/design-system/components/score-ring";
import { Card } from "@/design-system/components/card";
import {
  Badge,
  StatusPill,
  healthFromScore,
  HEALTH_LABEL,
} from "@/design-system/components/status";
import { Button } from "@/design-system/components/button";
import { Pulse } from "@/features/cockpit/pulse";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Rapport de conformité partagé",
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
};

const long = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  day: "numeric",
  month: "long",
  year: "numeric",
});
const STATUS: Record<string, string> = {
  TODO: "À faire",
  IN_PROGRESS: "En cours",
  BLOCKED: "Bloquée",
  DONE: "Terminée",
};

/** Rapport web en lecture seule, accessible par lien signé, figé au moment de sa génération. */
export default async function SharedReportPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const shared = await resolveSharedReport(token);
  if (!shared) notFound();
  const d = shared.data;
  return (
    <main id="contenu" className="container-k py-10 md:py-16">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <Logo />
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <a href={`/r/${token}/pdf`} download>
              <FileDown aria-hidden />
              Télécharger le PDF
            </a>
          </Button>
        </div>
      </header>

      <section className="mt-12 grid grid-cols-1 items-center gap-10 md:grid-cols-[1fr_auto]">
        <div>
          <p className="text-fg-subtle text-[0.875rem] font-[560] tracking-wide uppercase">
            {d.kind === "EXECUTIVE" ? "Synthèse direction" : "Rapport détaillé"} ·{" "}
            {long.format(new Date(d.generatedAt))}
          </p>
          <h1 className="text-h1 mt-3">{d.org.name}</h1>
          <p className="text-lead mt-3">
            Où en est la conformité : facturation électronique, cybersécurité, RGPD et NIS2.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Badge>Audit : {d.status}</Badge>
            <Badge>Référentiel {d.referentialVersion}</Badge>
            <Badge>{Math.round(d.score.completion * 100)} % des questions renseignées</Badge>
          </div>
        </div>
        <div className="justify-self-center text-center">
          <ScoreRing score={d.score.global} size={220} />
          {d.score.level ? (
            <p className="text-fg-muted mt-3 font-[560]">Niveau {d.score.level}</p>
          ) : null}
        </div>
      </section>

      <Domains data={d} />

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-6">
          <h2 className="text-h3">
            {d.kind === "EXECUTIVE" ? "Les cinq priorités" : "Plan d'action"}
          </h2>
          {d.priorities.length === 0 ? (
            <p className="text-fg-muted mt-3">Aucune action ouverte à la date du rapport.</p>
          ) : (
            <ol className="mt-4 grid gap-3">
              {d.priorities.map((p, i) => (
                <li key={i} className="bg-surface-2 flex gap-4 rounded-[14px] p-4">
                  <span className="text-accent w-6 shrink-0 text-right font-[700] tabular-nums">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-[580]">{p.title}</p>
                    <p className="text-fg-subtle mt-1 text-[0.8125rem]">
                      {p.domain} · +{p.gain} pts estimés · {STATUS[p.status] ?? p.status}
                      {p.dueAt ? ` · échéance ${long.format(new Date(p.dueAt))}` : ""}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Card>
        <div className="grid content-start gap-6">
          <Card className="p-6">
            <h2 className="text-h3">Trajectoire</h2>
            <div className="mt-4">
              <Pulse history={d.history} height={110} />
            </div>
          </Card>
          <Card className="p-6">
            <h2 className="text-h3">Échéances</h2>
            {d.deadlines.length === 0 ? (
              <p className="text-fg-muted mt-3">Aucune échéance référencée.</p>
            ) : (
              <ul className="mt-4 grid gap-3">
                {d.deadlines.map((e, i) => (
                  <li key={i}>
                    <p className="font-[560]">{e.title}</p>
                    <p className="text-fg-subtle text-[0.8125rem]">
                      {long.format(new Date(e.date))} · {e.status}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card className="grid grid-cols-2 gap-4 p-6">
            <Stat label="Actions terminées" value={d.stats.actionsDone} />
            <Stat label="Actions ouvertes" value={d.stats.actionsOpen} />
            <Stat label="Preuves" value={d.stats.evidences} />
            <Stat label="Preuves expirées" value={d.stats.evidencesExpired} />
          </Card>
        </div>
      </div>

      {d.questions.length > 0 ? <Questions data={d} /> : null}

      <footer className="border-border mt-12 grid gap-2 border-t pt-6">
        {d.notices.map((n) => (
          <p key={n} className="text-fg-subtle flex items-start gap-2 text-[0.8125rem]">
            <Info aria-hidden className="mt-0.5 size-3.5 shrink-0" />
            {n}
          </p>
        ))}
        <p className="text-fg-subtle text-[0.8125rem]">
          Rapport figé le {long.format(new Date(d.generatedAt))}, partagé en lecture seule. Lien
          valable jusqu&apos;au {long.format(shared.expiresAt)}.
        </p>
      </footer>
    </main>
  );
}

function Domains({ data }: { data: ReportData }) {
  return (
    <section
      aria-label="Scores par domaine"
      className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {data.domains.map((dm) => {
        const h = healthFromScore(dm.score);
        return (
          <Card key={dm.key} className="p-5">
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-[600]">{dm.label}</h2>
              {dm.indicative ? <Badge>Indicatif</Badge> : null}
            </div>
            <p className="mt-3 text-[2.25rem] leading-none font-[700]">
              {dm.score ?? "—"}
              {dm.score !== null ? (
                <span className="text-fg-subtle text-[1rem] font-[560]"> /100</span>
              ) : null}
            </p>
            <div className="bg-surface-3 mt-4 h-1.5 overflow-hidden rounded-full" aria-hidden>
              <div
                className="h-full rounded-full"
                style={{
                  width: `${dm.score ?? 0}%`,
                  background: `var(--${h === "neutral" ? "fg-subtle" : h})`,
                }}
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <StatusPill health={h}>{HEALTH_LABEL[h]}</StatusPill>
              <span className="text-fg-subtle text-[0.8125rem]">
                {dm.answered}/{dm.total} réponses
                {dm.criticalFailures
                  ? ` · ${dm.criticalFailures} point${dm.criticalFailures > 1 ? "s" : ""} critique${dm.criticalFailures > 1 ? "s" : ""}`
                  : ""}
              </span>
            </div>
          </Card>
        );
      })}
    </section>
  );
}

function Questions({ data }: { data: ReportData }) {
  const groups = Map.groupBy(data.questions, (q) => q.domain);
  return (
    <section className="mt-12 grid gap-6">
      <h2 className="text-h2">Détail des réponses</h2>
      {[...groups].map(([domain, qs]) => (
        <Card key={domain} className="overflow-x-auto p-0">
          <table className="w-full min-w-[640px] text-left text-[0.875rem]">
            <caption className="text-h3 px-5 pt-5 pb-3 text-left">{domain}</caption>
            <thead className="text-fg-subtle text-[0.75rem] uppercase">
              <tr>
                <th scope="col" className="px-5 py-2 font-[560]">
                  Question
                </th>
                <th scope="col" className="px-3 py-2 font-[560]">
                  Réponse
                </th>
                <th scope="col" className="px-5 py-2 text-right font-[560]">
                  Preuves
                </th>
              </tr>
            </thead>
            <tbody className="divide-border divide-y">
              {qs.map((q) => (
                <tr key={q.id}>
                  <td className="px-5 py-3">
                    <p>{q.text}</p>
                    {q.comment ? (
                      <p className="text-fg-subtle mt-1 text-[0.8125rem]">{q.comment}</p>
                    ) : null}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">{q.answer ?? "Sans réponse"}</td>
                  <td className="px-5 py-3 text-right tabular-nums">{q.evidences}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ))}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="text-[1.75rem] leading-none font-[700]">{value}</p>
      <p className="text-fg-subtle mt-1.5 text-[0.8125rem]">{label}</p>
    </div>
  );
}
