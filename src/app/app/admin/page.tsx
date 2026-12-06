import type { Metadata } from "next";
import { requirePlatform } from "@/server/auth/platform";
import { getAdminMetrics } from "@/features/metrics/service";
import { BarList, ColumnChart } from "@/features/metrics/ui/charts";
import { Card } from "@/design-system/components/card";
import { EmptyState } from "@/design-system/components/empty-state";
import { getT } from "@/i18n/server";

export const metadata: Metadata = { title: "Pilotage" };

const eur = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});
const pct = new Intl.NumberFormat("fr-FR", { style: "percent", maximumFractionDigits: 1 });
const monthFmt = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "UTC",
  month: "short",
  year: "2-digit",
});
const month = (p: string) => monthFmt.format(new Date(`${p}-01T00:00:00Z`));

export default async function AdminPage() {
  const ctx = await requirePlatform("admin:metrics");
  const m = await getAdminMetrics(ctx);
  const kpis = [
    {
      label: "MRR (HT)",
      value: eur.format(m.mrrCents / 100),
      note: `ARR ${eur.format(m.arrCents / 100)}`,
    },
    { label: "Clients abonnés", value: String(m.customers), note: `${m.pastDue} en impayé` },
    { label: "Panier moyen mensuel", value: eur.format(m.arpaCents / 100), note: "HT par client" },
    {
      label: "Churn 30 jours",
      value: m.churn30.rate === null ? "—" : pct.format(m.churn30.rate),
      note: `${m.churn30.churned} résiliation${m.churn30.churned > 1 ? "s" : ""} sur ${m.churn30.base}`,
    },
  ];
  const funnelTop = m.funnel[0]?.value ?? 0;
  return (
    <div className="mx-auto grid max-w-[1240px] gap-8">
      <header>
        <h1 className="text-h1">{(await getT()).app.nav.metrics}.</h1>
        <p className="text-lead mt-2 max-w-[62ch]">
          Revenus récurrents, conversion et acquisition. Montants hors taxes ; les abonnements
          annuels sont lissés sur douze mois.
        </p>
      </header>

      <section
        aria-label="Indicateurs clés"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        {kpis.map((k) => (
          <Card key={k.label} className="p-5">
            <p className="text-fg-muted text-[0.875rem]">{k.label}</p>
            <p className="mt-2 text-[2rem] leading-none font-[680] tracking-tight">{k.value}</p>
            <p className="text-fg-subtle mt-2 text-[0.8125rem]">{k.note}</p>
          </Card>
        ))}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card className="grid gap-4 p-6">
          <h2 className="text-[1.0625rem] font-[620] tracking-[-0.015em]">MRR sur douze mois</h2>
          <ColumnChart
            title="MRR mensuel hors taxes, douze derniers mois"
            points={m.history.map((h) => ({
              key: h.month,
              label: month(h.month),
              value: h.cents,
              display: eur.format(h.cents / 100),
            }))}
          />
        </Card>
        <Card className="grid content-start gap-4 p-6">
          <h2 className="text-[1.0625rem] font-[620] tracking-[-0.015em]">
            Entonnoir sur 90 jours
          </h2>
          <BarList
            title="Entonnoir d'acquisition sur 90 jours"
            points={m.funnel.map((f, i) => ({
              key: f.key,
              label: f.label,
              value: f.value,
              display: String(f.value),
              note:
                i > 0 && funnelTop > 0 ? `${Math.round((f.value / funnelTop) * 100)} %` : undefined,
            }))}
          />
          <p className="text-fg-subtle text-[0.8125rem]">
            Pourcentages rapportés aux diagnostics gratuits. Un prospect peut venir d&apos;un salon
            ou d&apos;un import, sans diagnostic.
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_1.25fr]">
        <Card className="grid content-start gap-4 p-6">
          <h2 className="text-[1.0625rem] font-[620] tracking-[-0.015em]">Secteurs</h2>
          {m.sectors.length ? (
            <BarList
              title="Organisations par secteur"
              points={m.sectors.map((s) => ({
                key: s.slug,
                label: s.name,
                value: s.organizations,
                display: `${s.organizations} org.`,
                note: `${s.customers} client${s.customers > 1 ? "s" : ""}${
                  s.averageScore !== null ? ` · score moyen ${s.averageScore}` : ""
                }`,
              }))}
            />
          ) : (
            <EmptyState
              title="Aucune organisation"
              description="Les inscriptions apparaîtront ici."
            />
          )}
        </Card>
        <Card className="grid content-start gap-4 p-0">
          <h2 className="px-6 pt-6 text-[1.0625rem] font-[620] tracking-[-0.015em]">
            Prescripteurs
          </h2>
          {m.prescribers.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-[0.9375rem]">
                <thead className="text-fg-muted text-left text-[0.8125rem]">
                  <tr className="border-border border-b">
                    <th className="px-6 py-2 font-[560]">Cabinet</th>
                    <th className="px-3 py-2 text-right font-[560]">Visites</th>
                    <th className="px-3 py-2 text-right font-[560]">Inscrits</th>
                    <th className="px-3 py-2 text-right font-[560]">Clients</th>
                    <th className="px-6 py-2 text-right font-[560]">Commissions</th>
                  </tr>
                </thead>
                <tbody className="divide-border divide-y">
                  {m.prescribers.map((p) => (
                    <tr key={p.id}>
                      <td className="px-6 py-3">
                        <span className="font-[580]">{p.firmName}</span>
                        <span className="text-fg-subtle ml-2 font-mono text-[0.75rem]">
                          {p.code}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">{p.clicks}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{p.signups}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{p.customers}</td>
                      <td className="px-6 py-3 text-right font-[600] tabular-nums">
                        {eur.format(p.commissionsCents / 100)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              title="Aucun prescripteur"
              description="Les cabinets partenaires apparaîtront ici."
            />
          )}
        </Card>
      </div>
    </div>
  );
}
