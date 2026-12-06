import type { Metadata } from "next";
import { ArrowDownRight, ArrowUpRight, CheckCircle2 } from "lucide-react";
import { requirePlatform } from "@/server/auth/platform";
import { getPortfolio } from "@/features/portfolio/service";
import { OpenOrgButton } from "@/features/portfolio/ui/open-org";
import { getSectors } from "@/content/load";
import { Card } from "@/design-system/components/card";
import { Badge, StatusPill, healthFromScore } from "@/design-system/components/status";
import { EmptyState } from "@/design-system/components/empty-state";
import { getT } from "@/i18n/server";

export const metadata: Metadata = { title: "Portefeuille" };

const dateFmt = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  day: "numeric",
  month: "short",
});

const SUB_LABEL: Record<string, string> = {
  ACTIVE: "Abonné",
  TRIALING: "Essai",
  PAST_DUE: "Impayé",
  SUSPENDED: "Lecture seule",
  CANCELED: "Résilié",
  INCOMPLETE: "Paiement en cours",
};

export default async function PortfolioPage() {
  const ctx = await requirePlatform("portfolio:read");
  const rows = await getPortfolio(ctx);
  const sectors = new Map(getSectors().map((s) => [s.slug, s.name]));
  const atRisk = rows.filter((r) => r.risks.length > 0).length;
  const scored = rows.filter((r) => r.score !== null);
  const avg = scored.length
    ? Math.round(scored.reduce((s, r) => s + r.score!, 0) / scored.length)
    : null;
  const overdue = rows.reduce((s, r) => s + r.overdue, 0);
  const kpis = [
    { label: "Clients suivis", value: String(rows.length) },
    { label: "À surveiller", value: String(atRisk) },
    { label: "Score moyen", value: avg === null ? "—" : `${avg} / 100` },
    { label: "Actions en retard", value: String(overdue) },
  ];

  return (
    <div className="mx-auto grid max-w-[1240px] gap-8">
      <header>
        <h1 className="text-h1">{(await getT()).app.nav.portfolio}.</h1>
        <p className="text-lead mt-2 max-w-[62ch]">
          Vos clients, les plus fragiles en premier. Chaque alerte dit pourquoi elle apparaît.
        </p>
      </header>

      <section
        aria-label="Indicateurs du portefeuille"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        {kpis.map((k) => (
          <Card key={k.label} className="p-5">
            <p className="text-fg-muted text-[0.875rem]">{k.label}</p>
            <p className="mt-2 text-[2rem] leading-none font-[680] tracking-tight">{k.value}</p>
          </Card>
        ))}
      </section>

      {rows.length === 0 ? (
        <Card>
          <EmptyState
            title="Aucun client assigné"
            description="Les entreprises qui vous sont confiées apparaîtront ici."
          />
        </Card>
      ) : (
        <section aria-label="Clients" className="grid gap-3">
          {rows.map((r) => (
            <Card key={r.id} as="article" className="grid gap-4 p-5 sm:p-5">
              <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
                <div className="min-w-[220px] flex-1">
                  <h2 className="text-[1.0625rem] font-[620] tracking-[-0.015em]">{r.name}</h2>
                  <p className="text-fg-subtle text-[0.8125rem]">
                    {sectors.get(r.sector) ?? r.sector} · {r.headcount} salariés
                    {r.lastActivityAt ? ` · activité le ${dateFmt.format(r.lastActivityAt)}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {r.subscription ? (
                    <Badge>{SUB_LABEL[r.subscription] ?? r.subscription}</Badge>
                  ) : null}
                  {r.onboarding ? <Badge>Démarrage</Badge> : null}
                  <StatusPill health={healthFromScore(r.score)}>
                    {r.score === null ? "Pas encore de score" : `Score ${r.score} / 100`}
                  </StatusPill>
                  {r.trend30 !== null && r.trend30 !== 0 ? (
                    <span className="text-fg-muted inline-flex items-center gap-0.5 text-[0.8125rem] tabular-nums">
                      {r.trend30 > 0 ? (
                        <ArrowUpRight aria-hidden className="size-4" />
                      ) : (
                        <ArrowDownRight aria-hidden className="size-4" />
                      )}
                      {r.trend30 > 0 ? "+" : ""}
                      {r.trend30} en 30 j
                    </span>
                  ) : null}
                  <OpenOrgButton orgId={r.id} name={r.name} />
                </div>
              </div>
              <dl className="text-fg-muted grid grid-cols-2 gap-3 text-[0.8125rem] sm:grid-cols-4">
                <div>
                  <dt>Actions ouvertes</dt>
                  <dd className="text-fg text-[1rem] font-[620]">{r.openActions}</dd>
                </div>
                <div>
                  <dt>En retard</dt>
                  <dd className="text-fg text-[1rem] font-[620]">{r.overdue}</dd>
                </div>
                <div>
                  <dt>Preuves expirées</dt>
                  <dd className="text-fg text-[1rem] font-[620]">{r.expiredEvidence}</dd>
                </div>
                <div>
                  <dt>Expirent sous 30 j</dt>
                  <dd className="text-fg text-[1rem] font-[620]">{r.expiringEvidence}</dd>
                </div>
              </dl>
              {r.risks.length ? (
                <ul
                  className="flex flex-wrap gap-2"
                  aria-label={`Points de vigilance pour ${r.name}`}
                >
                  {r.risks.map((reason) => (
                    <li key={reason}>
                      <StatusPill health="warn">{reason}</StatusPill>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-fg-muted inline-flex items-center gap-1.5 text-[0.8125rem]">
                  <CheckCircle2 aria-hidden className="text-ok size-4" />
                  Rien à signaler
                </p>
              )}
            </Card>
          ))}
        </section>
      )}
    </div>
  );
}
