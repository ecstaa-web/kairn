import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, CalendarClock, CircleAlert } from "lucide-react";
import { requireCtx } from "@/server/auth/context";
import { getCockpit } from "@/features/cockpit/data";
import { Pulse } from "@/features/cockpit/pulse";
import { ScoreRing } from "@/design-system/components/score-ring";
import { DomainCairn } from "@/design-system/components/domain-cairn";
import { Card } from "@/design-system/components/card";
import {
  Badge,
  StatusPill,
  healthFromScore,
  HEALTH_LABEL,
} from "@/design-system/components/status";
import { Button } from "@/design-system/components/button";
import { Progress } from "@/design-system/components/progress";
import { Disclaimer } from "@/design-system/components/disclaimer";
import { Counter } from "@/design-system/components/counter";

const dateFmt = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  day: "numeric",
  month: "long",
  year: "numeric",
});
const shortFmt = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  day: "numeric",
  month: "long",
});

export default async function CockpitPage() {
  const ctx = await requireCtx("org:read");
  if (ctx.org.status === "ONBOARDING" && ctx.role === "CLIENT_OWNER") redirect("/app/bienvenue");
  const c = await getCockpit(ctx);
  const firstName = ctx.user.name.split(" ")[0];
  const health = healthFromScore(c.score.global);
  const domains = c.bundle.domains.map((d) => ({
    key: d.domain,
    label: c.scoring.domains[d.domain]?.label ?? d.title,
    short: c.scoring.domains[d.domain]?.short ?? d.title,
    score: c.score.domains[d.domain]?.score ?? null,
    indicative: d.indicative,
  }));
  const completion = Math.round(c.score.completion * 100);

  return (
    <div className="mx-auto max-w-[1240px]">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-fg-subtle text-[0.875rem] first-letter:uppercase">
            {dateFmt.format(new Date())}
          </p>
          <h1 className="text-h1 mt-1">Bonjour {firstName}.</h1>
          <p className="text-fg-muted mt-2">{ctx.org.name}</p>
        </div>
        {completion < 100 ? (
          <Button asChild>
            <Link href="/app/audit">
              {completion === 0 ? "Commencer l'audit" : "Reprendre l'audit"}{" "}
              <ArrowRight aria-hidden />
            </Link>
          </Button>
        ) : null}
      </header>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <Card className="relative overflow-hidden p-6 sm:p-8" spotlight>
          <div
            aria-hidden
            className="pointer-events-none absolute -top-24 -left-24 size-[420px] rounded-full bg-[radial-gradient(closest-side,var(--glow),transparent)] opacity-60"
          />
          <div className="relative grid items-center gap-8 sm:grid-cols-[auto_minmax(0,1fr)]">
            <ScoreRing score={c.score.global} size={232} breathing className="mx-auto" />
            <div>
              <h2 className="text-h3">Pouls Kairn</h2>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <StatusPill health={health}>{HEALTH_LABEL[health]}</StatusPill>
                {c.level.current ? <Badge>Niveau {c.level.current.label}</Badge> : null}
              </div>
              <p className="text-fg-muted mt-4 text-[0.9375rem]">
                {c.progressSinceStart !== null && c.progressSinceStart > 0 && c.sinceDate ? (
                  <>
                    <strong className="text-fg font-[620]">
                      +<Counter value={c.progressSinceStart} /> points
                    </strong>{" "}
                    depuis le {shortFmt.format(c.sinceDate)}.{" "}
                  </>
                ) : null}
                {c.level.next && c.score.global !== null
                  ? `Encore ${c.level.next.min - c.score.global} points pour atteindre le niveau ${c.level.next.label}.`
                  : c.score.global === null
                    ? "Répondez aux premières questions de l'audit pour obtenir votre score."
                    : "Niveau le plus élevé atteint : l'enjeu est désormais de le maintenir."}
              </p>
              <div className="mt-5">
                <Pulse history={c.history} />
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-6 sm:p-8">
          <h2 className="text-h3">Par domaine</h2>
          <div className="mt-6 grid items-center gap-6 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)]">
            <DomainCairn
              domains={domains.map((d) => ({ key: d.key, label: d.short, score: d.score }))}
            />
            <ul className="flex flex-col gap-3">
              {domains.map((d) => (
                <li key={d.key} className="flex items-center justify-between gap-3">
                  <span className="text-[0.9375rem]">
                    {d.label}
                    {d.indicative ? <span className="text-fg-subtle"> (indicatif)</span> : null}
                  </span>
                  <span className="tabular font-[620]">{d.score ?? "—"}</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <Card className="p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-h3">Les trois prochains gestes</h2>
            <Link
              href="/app/plan"
              className="text-accent text-[0.875rem] font-[560] hover:underline"
            >
              Tout le plan
            </Link>
          </div>
          {c.topActions.length === 0 ? (
            <p className="text-fg-muted mt-4">
              Aucune action ouverte. Les réponses de l&apos;audit alimentent le plan au fur et à
              mesure.
            </p>
          ) : (
            <ol className="mt-5 flex flex-col gap-3">
              {c.topActions.map((a, i) => (
                <li
                  key={a.id}
                  className="bg-surface-2/60 flex items-start gap-4 rounded-[14px] p-4"
                >
                  <span className="bg-accent-soft text-accent grid size-8 shrink-0 place-items-center rounded-full text-[0.875rem] font-[650]">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-[560]">{a.title}</p>
                    <p className="text-fg-subtle mt-1 text-[0.8125rem]">
                      {c.scoring.domains[a.domain]?.label} · effort{" "}
                      {["", "rapide", "moyen", "important"][a.effort]}
                    </p>
                  </div>
                  {a.gain > 0 ? (
                    <span className="text-ok shrink-0 text-[0.875rem] font-[620]">
                      +{a.gain} pts
                    </span>
                  ) : null}
                </li>
              ))}
            </ol>
          )}
        </Card>

        <Card className="p-6 sm:p-8">
          <h2 className="text-h3">Échéances</h2>
          {c.deadlines.length === 0 ? (
            <p className="text-fg-muted mt-4">Aucune échéance dans les prochaines semaines.</p>
          ) : (
            <ul className="mt-5 flex flex-col gap-4">
              {c.deadlines.map((d) => (
                <li key={`${d.kind}-${d.key}`} className="flex items-start gap-3">
                  {d.status === "late" ? (
                    <CircleAlert className="text-crit mt-0.5 size-4 shrink-0" aria-hidden />
                  ) : (
                    <CalendarClock className="text-fg-subtle mt-0.5 size-4 shrink-0" aria-hidden />
                  )}
                  <div className="min-w-0">
                    <p className="text-[0.9375rem]">{d.title}</p>
                    <p className="text-fg-subtle text-[0.8125rem]">
                      {d.status === "late" ? "En retard · " : ""}
                      {dateFmt.format(d.date)}
                      {d.kind === "regulatory"
                        ? d.status === "verified"
                          ? " · échéance réglementaire"
                          : " · hypothèse à confirmer"
                        : " · action du plan"}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
        <Card>
          <p className="text-fg-muted text-[0.875rem]">Audit complété</p>
          <p className="text-h2 mt-1">
            <Counter value={completion} /> %
          </p>
          <Progress value={completion} className="mt-3" label="Progression de l'audit" />
        </Card>
        <Card>
          <p className="text-fg-muted text-[0.875rem]">Actions ouvertes</p>
          <p className="text-h2 mt-1">
            <Counter value={c.openActions} />
          </p>
          <p className="text-fg-subtle mt-2 text-[0.8125rem]">
            {c.blocked > 0
              ? `dont ${c.blocked} bloquée${c.blocked > 1 ? "s" : ""}`
              : "aucune bloquée"}
          </p>
        </Card>
        <Card>
          <p className="text-fg-muted text-[0.875rem]">Terminées en 30 jours</p>
          <p className="text-h2 mt-1">
            <Counter value={c.doneThisMonth} />
          </p>
          <p className="text-fg-subtle mt-2 text-[0.8125rem]">
            Chaque action terminée fait monter le score.
          </p>
        </Card>
      </div>

      <div className="mt-8 flex flex-col gap-1">
        <Disclaimer kind="decisionSupport" />
        <Disclaimer kind="regulatoryDraft" />
      </div>
    </div>
  );
}
