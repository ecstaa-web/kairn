import type { Metadata } from "next";
import { FileSpreadsheet, Lock } from "lucide-react";
import { requirePlatform } from "@/server/auth/platform";
import { env } from "@/config/env";
import { getPartnerDashboard } from "@/features/referral/service";
import { CopyLink } from "@/features/referral/ui/copy-link";
import { Card } from "@/design-system/components/card";
import { Badge, StatusPill, healthFromScore } from "@/design-system/components/status";
import { EmptyState } from "@/design-system/components/empty-state";
import { buttonVariants } from "@/design-system/components/button-variants";
import { getT } from "@/i18n/server";

export const metadata: Metadata = { title: "Espace partenaire" };

const eur = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const dateFmt = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  day: "numeric",
  month: "long",
  year: "numeric",
});
const monthFmt = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "UTC",
  month: "long",
  year: "numeric",
});
const month = (p: string) => monthFmt.format(new Date(`${p}-01T00:00:00Z`));

const STATUS: Record<string, string> = {
  CLICKED: "Visite",
  SIGNED_UP: "Inscrit",
  CONVERTED: "Client",
  CHURNED: "Résilié",
};

export default async function PartnerPage() {
  const ctx = await requirePlatform("referral:read");
  const data = await getPartnerDashboard(ctx);
  if (!data)
    return (
      <Card className="mx-auto max-w-[720px]">
        <EmptyState
          title="Aucun cabinet associé"
          description="Votre compte n'est pas encore rattaché à un cabinet prescripteur. Contactez votre interlocuteur Kairn."
        />
      </Card>
    );
  const link = `${env().APP_URL}/p/${data.prescriber.code}`;
  const kpis = [
    { label: "Visites via votre lien", value: String(data.stats.clicks) },
    { label: "Entreprises inscrites", value: String(data.stats.signups) },
    { label: "Clients abonnés", value: String(data.stats.converted) },
    { label: "Commissions ce mois", value: eur.format(data.stats.monthCents / 100) },
  ];
  return (
    <div className="mx-auto grid max-w-[1240px] gap-8">
      <header>
        <p className="text-fg-subtle text-[0.875rem]">{data.prescriber.firmName}</p>
        <h1 className="text-h1">{(await getT()).app.nav.partner}.</h1>
        <p className="text-lead mt-2 max-w-[62ch]">
          Recommandez Kairn à vos clients : vous suivez leur inscription et vos commissions, jamais
          leurs données de conformité sans leur accord explicite.
        </p>
      </header>

      <section aria-labelledby="lien" className="grid gap-3">
        <h2 id="lien" className="text-h3">
          Votre lien de recommandation
        </h2>
        <CopyLink url={link} />
        <p className="text-fg-subtle text-[0.8125rem]">
          Valable 90 jours sur le navigateur de la personne qui clique. Commission de{" "}
          {Math.round(data.prescriber.commissionRate * 100)} % du montant HT encaissé.
        </p>
      </section>

      <section
        aria-label="Indicateurs"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        {kpis.map((k) => (
          <Card key={k.label} className="p-5">
            <p className="text-fg-muted text-[0.875rem]">{k.label}</p>
            <p className="mt-2 text-[2rem] leading-none font-[680] tracking-tight">{k.value}</p>
          </Card>
        ))}
      </section>

      <section aria-labelledby="clients" className="grid gap-4">
        <h2 id="clients" className="text-h3">
          Entreprises recommandées
        </h2>
        {data.clients.length === 0 ? (
          <Card>
            <EmptyState
              title="Aucune inscription pour l'instant"
              description="Partagez votre lien : les entreprises qui s'inscrivent apparaîtront ici."
            />
          </Card>
        ) : (
          <Card className="divide-border divide-y p-0">
            {data.clients.map((c) => (
              <div
                key={c.referralId}
                className="flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4"
              >
                <div className="min-w-[220px] flex-1">
                  <p className="font-[600]">{c.name}</p>
                  <p className="text-fg-subtle text-[0.8125rem]">
                    Depuis le {dateFmt.format(c.since)}
                  </p>
                </div>
                <Badge>{STATUS[c.status] ?? c.status}</Badge>
                {c.score ? (
                  <StatusPill health={healthFromScore(c.score.global)}>
                    Score {c.score.global ?? "—"} / 100
                  </StatusPill>
                ) : (
                  <span className="text-fg-subtle inline-flex items-center gap-1.5 text-[0.8125rem]">
                    <Lock aria-hidden className="size-3.5" />
                    Score non partagé
                  </span>
                )}
              </div>
            ))}
          </Card>
        )}
        <p className="text-fg-subtle text-[0.8125rem]">
          Le score n&apos;apparaît que si le dirigeant l&apos;a autorisé depuis son espace ; il peut
          retirer cet accord à tout moment.
        </p>
      </section>

      <section aria-labelledby="commissions" className="grid gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="commissions" className="text-h3">
            Commissions
          </h2>
          <a
            href="/api/partenaire/commissions"
            className={buttonVariants({ variant: "secondary", size: "sm" })}
            download
          >
            <FileSpreadsheet aria-hidden />
            Export CSV
          </a>
        </div>
        {data.commissions.length === 0 ? (
          <Card>
            <EmptyState
              title="Pas encore de commission"
              description="Elles sont calculées à chaque facture payée par un client recommandé."
            />
          </Card>
        ) : (
          <Card className="overflow-x-auto p-0">
            <table className="w-full min-w-[560px] text-[0.9375rem]">
              <thead className="text-fg-muted text-left text-[0.8125rem]">
                <tr className="border-border border-b">
                  <th className="px-5 py-3 font-[560]">Mois</th>
                  <th className="px-5 py-3 font-[560]">Client</th>
                  <th className="px-5 py-3 text-right font-[560]">Base HT</th>
                  <th className="px-5 py-3 text-right font-[560]">Commission</th>
                  <th className="px-5 py-3 font-[560]">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-border divide-y">
                {data.commissions.map((c) => (
                  <tr key={c.id}>
                    <td className="px-5 py-3 capitalize">{month(c.period)}</td>
                    <td className="px-5 py-3">{c.client}</td>
                    <td className="px-5 py-3 text-right tabular-nums">
                      {eur.format(c.baseCents / 100)}
                    </td>
                    <td className="px-5 py-3 text-right font-[600] tabular-nums">
                      {eur.format(c.amountCents / 100)}
                    </td>
                    <td className="px-5 py-3">{c.status === "PAID" ? "Versée" : "À verser"}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-border border-t">
                  <td className="px-5 py-3 font-[600]" colSpan={3}>
                    Total
                  </td>
                  <td className="px-5 py-3 text-right font-[680] tabular-nums">
                    {eur.format(data.stats.totalCents / 100)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </Card>
        )}
      </section>
    </div>
  );
}
