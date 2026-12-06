import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requirePlatform } from "@/server/auth/platform";
import { getLead } from "@/features/crm/service";
import { LeadPanel } from "@/features/crm/ui/lead-panel";
import { Card } from "@/design-system/components/card";
import { Badge } from "@/design-system/components/status";
import { addNoteAction, moveLeadAction, unsubscribeLeadAction } from "../actions";

export const metadata: Metadata = { title: "Prospect" };

const dt = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
const KIND: Record<string, string> = {
  note: "Note",
  stage: "Changement d'étape",
  email: "Email",
  import: "Import",
  unsubscribe: "Désinscription",
  diagnostic: "Diagnostic",
};

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await requirePlatform("crm:manage");
  const { id } = await params;
  const data = await getLead(ctx, id);
  if (!data) notFound();
  const { lead, consents, suppressed } = data;
  return (
    <div className="mx-auto grid max-w-[1180px] gap-8">
      <Link
        href="/app/crm"
        className="text-fg-muted inline-flex items-center gap-1.5 text-[0.875rem] hover:underline"
      >
        <ArrowLeft aria-hidden className="size-4" /> Prospects
      </Link>
      <header>
        <h1 className="text-h1">{lead.company ?? lead.name ?? lead.email}</h1>
        <p className="text-lead mt-2">
          {lead.name ? `${lead.name} · ` : ""}
          {lead.email}
          {lead.headcount ? ` · ${lead.headcount} salariés` : ""}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Badge>Source : {lead.source}</Badge>
          {lead.prescriberCode ? <Badge>Prescripteur {lead.prescriberCode}</Badge> : null}
          <Badge>
            {suppressed || lead.unsubscribedAt
              ? "Désinscrit"
              : lead.marketingOptIn
                ? `Emails acceptés · séquence ${lead.sequenceStep}/3`
                : "Pas de consentement marketing"}
          </Badge>
        </div>
      </header>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="grid content-start gap-6">
          <section aria-labelledby="historique" className="grid gap-3">
            <h2 id="historique" className="text-h3">
              Historique
            </h2>
            <Card className="divide-border divide-y p-0">
              {lead.activities.length === 0 ? (
                <p className="text-fg-muted px-5 py-4">Aucune activité.</p>
              ) : (
                lead.activities.map((a) => (
                  <div key={a.id} className="px-5 py-3.5">
                    <p className="text-fg-subtle text-[0.8125rem]">
                      {KIND[a.kind] ?? a.kind} · {dt.format(a.createdAt)}
                    </p>
                    {a.note ? <p className="mt-0.5 whitespace-pre-line">{a.note}</p> : null}
                  </div>
                ))
              )}
            </Card>
          </section>
          <section aria-labelledby="diagnostics" className="grid gap-3">
            <h2 id="diagnostics" className="text-h3">
              Diagnostics
            </h2>
            <Card className="divide-border divide-y p-0">
              {lead.diagnostics.length === 0 ? (
                <p className="text-fg-muted px-5 py-4">Aucun diagnostic.</p>
              ) : (
                lead.diagnostics.map((d) => (
                  <p key={d.id} className="flex justify-between px-5 py-3.5">
                    <span>{dt.format(d.createdAt)}</span>
                    <span className="font-[620]">{d.score} / 100</span>
                  </p>
                ))
              )}
            </Card>
          </section>
          <section aria-labelledby="consentements" className="grid gap-3">
            <h2 id="consentements" className="text-h3">
              Consentements
            </h2>
            <Card className="divide-border divide-y p-0">
              {consents.length === 0 ? (
                <p className="text-fg-muted px-5 py-4">Aucun consentement enregistré.</p>
              ) : (
                consents.map((c) => (
                  <p
                    key={c.id}
                    className="flex flex-wrap justify-between gap-2 px-5 py-3.5 text-[0.9375rem]"
                  >
                    <span>
                      {c.purpose} (v. {c.version}) · {c.source}
                    </span>
                    <span className={c.granted ? "text-ok" : "text-crit"}>
                      {c.granted ? "accordé" : "retiré"} le {dt.format(c.createdAt)}
                    </span>
                  </p>
                ))
              )}
            </Card>
          </section>
        </div>
        <LeadPanel
          id={lead.id}
          stage={lead.stage}
          unsubscribed={suppressed || lead.unsubscribedAt !== null}
          move={moveLeadAction}
          addNote={addNoteAction}
          unsubscribe={unsubscribeLeadAction}
        />
      </div>
    </div>
  );
}
