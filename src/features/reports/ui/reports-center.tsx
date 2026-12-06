"use client";

import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Copy, FileDown, FileSpreadsheet, FileText, Link2, Loader2, X } from "lucide-react";
import { Button, buttonVariants } from "@/design-system/components/button";
import { Card } from "@/design-system/components/card";
import { Badge } from "@/design-system/components/status";
import { Dialog, DialogContent } from "@/design-system/components/overlay";
import { Field, Select } from "@/design-system/components/form";
import { EmptyState } from "@/design-system/components/empty-state";
import { useToast } from "@/design-system/components/toast";

type Kind = "EXECUTIVE" | "DETAILED";
type Report = { id: string; kind: Kind; createdAt: string; author: string };
type Link = {
  id: string;
  reportId: string;
  kind: Kind;
  reportDate: string;
  expiresAt: string;
  views: number;
};
type Fail = { ok: false; error: string };

const KIND: Record<Kind, { title: string; ready: string; detail: string }> = {
  EXECUTIVE: {
    title: "Synthèse direction",
    ready: "Synthèse direction prête",
    detail: "2 pages : score, domaines, cinq priorités, échéances.",
  },
  DETAILED: {
    title: "Rapport détaillé",
    ready: "Rapport détaillé prêt",
    detail: "Toutes les questions, réponses, commentaires et le plan complet.",
  },
};
const dateTime = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
const date = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  day: "numeric",
  month: "long",
});

export function ReportsCenter({
  reports,
  links,
  canGenerate,
  canShare,
  generate,
  share,
  revoke,
}: {
  reports: Report[];
  links: Link[];
  canGenerate: boolean;
  canShare: boolean;
  generate: (kind: string) => Promise<{ ok: true; id: string } | Fail>;
  share: (i: {
    reportId: string;
    days: number;
  }) => Promise<{ ok: true; url: string; expiresAt: string } | Fail>;
  revoke: (id: string) => Promise<{ ok: true } | Fail>;
}) {
  const { toast } = useToast();
  const [busy, setBusy] = useState<Kind | null>(null);
  const [, start] = useTransition();
  const [sharing, setSharing] = useState<Report | null>(null);

  const run = (kind: Kind) => {
    setBusy(kind);
    start(async () => {
      const res = await generate(kind);
      setBusy(null);
      if (!res.ok)
        return toast({ kind: "error", title: "Génération impossible", description: res.error });
      toast({
        kind: "success",
        title: KIND[kind].ready,
        description: "Figé à la date d'aujourd'hui, il ne bougera plus.",
      });
    });
  };

  return (
    <div className="grid gap-8">
      {canGenerate ? (
        <section aria-labelledby="gen-title" className="grid gap-4">
          <h2 id="gen-title" className="text-h3">
            Générer un rapport
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {(Object.keys(KIND) as Kind[]).map((k) => (
              <Card key={k} spotlight className="flex flex-col gap-4 p-6">
                <div className="flex items-start gap-4">
                  <span className="bg-accent-soft text-accent grid size-11 shrink-0 place-items-center rounded-[12px]">
                    <FileText aria-hidden className="size-5" />
                  </span>
                  <div>
                    <h3 className="text-[1.0625rem] font-[640]">{KIND[k].title}</h3>
                    <p className="text-fg-muted mt-1 text-[0.9375rem]">{KIND[k].detail}</p>
                  </div>
                </div>
                <Button
                  className="self-start"
                  variant={k === "EXECUTIVE" ? "primary" : "secondary"}
                  onClick={() => run(k)}
                  disabled={busy !== null}
                >
                  {busy === k ? <Loader2 aria-hidden className="animate-spin" /> : null}
                  {busy === k ? "Génération…" : "Générer"}
                </Button>
              </Card>
            ))}
          </div>
        </section>
      ) : null}

      <section aria-labelledby="list-title" className="grid gap-4">
        <h2 id="list-title" className="text-h3">
          Rapports générés
        </h2>
        {reports.length === 0 ? (
          <Card>
            <EmptyState
              title="Aucun rapport pour l'instant"
              description="Générez une synthèse : elle fige votre score et vos priorités du jour, prête à être transmise."
            />
          </Card>
        ) : (
          <Card className="divide-border divide-y p-0">
            <AnimatePresence initial={false}>
              {reports.map((r) => (
                <motion.div
                  key={r.id}
                  layout
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4"
                >
                  <div className="min-w-[220px] flex-1">
                    <p className="font-[600]">{KIND[r.kind].title}</p>
                    <p className="text-fg-subtle text-[0.8125rem]">
                      {dateTime.format(new Date(r.createdAt))} · {r.author}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={`/api/reports/${r.id}`}
                      className={buttonVariants({ variant: "outline", size: "sm" })}
                      download
                    >
                      <FileDown aria-hidden />
                      PDF
                    </a>
                    {canShare ? (
                      <Button variant="ghost" size="sm" onClick={() => setSharing(r)}>
                        <Link2 aria-hidden />
                        Partager
                      </Button>
                    ) : null}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </Card>
        )}
      </section>

      {canShare && links.length > 0 ? <ActiveLinks links={links} revoke={revoke} /> : null}

      {canGenerate ? (
        <section aria-labelledby="csv-title" className="grid gap-4">
          <div>
            <h2 id="csv-title" className="text-h3">
              Exports CSV
            </h2>
            <p className="text-fg-muted mt-1 text-[0.9375rem]">
              Séparateur point-virgule, compatible Excel et LibreOffice. Données du jour, non
              figées.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href="/api/exports/plan"
              className={buttonVariants({ variant: "secondary" })}
              download
            >
              <FileSpreadsheet aria-hidden />
              Plan d&apos;action
            </a>
            <a
              href="/api/exports/reponses"
              className={buttonVariants({ variant: "secondary" })}
              download
            >
              <FileSpreadsheet aria-hidden />
              Réponses de l&apos;audit
            </a>
          </div>
        </section>
      ) : null}

      <ShareDialog report={sharing} onClose={() => setSharing(null)} share={share} />
    </div>
  );
}

function ActiveLinks({
  links,
  revoke,
}: {
  links: Link[];
  revoke: (id: string) => Promise<{ ok: true } | Fail>;
}) {
  const { toast } = useToast();
  const [pending, start] = useTransition();
  return (
    <section aria-labelledby="links-title" className="grid gap-4">
      <h2 id="links-title" className="text-h3">
        Liens de partage actifs
      </h2>
      <Card className="divide-border divide-y p-0">
        {links.map((l) => (
          <div key={l.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4">
            <div className="min-w-[220px] flex-1">
              <p className="font-[600]">
                {KIND[l.kind].title} du {date.format(new Date(l.reportDate))}
              </p>
              <p className="text-fg-subtle text-[0.8125rem]">
                Expire le {date.format(new Date(l.expiresAt))} ·{" "}
                {l.views === 0
                  ? "pas encore consulté"
                  : `${l.views} consultation${l.views > 1 ? "s" : ""}`}
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const res = await revoke(l.id);
                  if (!res.ok)
                    return toast({
                      kind: "error",
                      title: "Révocation impossible",
                      description: res.error,
                    });
                  toast({
                    kind: "success",
                    title: "Lien révoqué",
                    description: "Il ne donne plus accès au rapport.",
                  });
                })
              }
            >
              <X aria-hidden />
              Révoquer
            </Button>
          </div>
        ))}
      </Card>
    </section>
  );
}

function ShareDialog({
  report,
  onClose,
  share,
}: {
  report: Report | null;
  onClose: () => void;
  share: (i: {
    reportId: string;
    days: number;
  }) => Promise<{ ok: true; url: string; expiresAt: string } | Fail>;
}) {
  const [days, setDays] = useState("14");
  const [result, setResult] = useState<{ url: string; expiresAt: string } | null>(null);
  const [error, setError] = useState<string>();
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();

  const close = () => {
    setResult(null);
    setError(undefined);
    setCopied(false);
    onClose();
  };

  return (
    <Dialog open={report !== null} onOpenChange={(o) => (o ? null : close())}>
      {report ? (
        <DialogContent
          title="Partager le rapport"
          description="Un lien en lecture seule, sans compte, qui expire automatiquement. Vous pouvez le révoquer à tout moment."
        >
          {result ? (
            <div className="grid gap-4">
              <div className="bg-surface-2 flex items-center gap-2 rounded-[12px] p-2 pl-3">
                <code
                  className="text-fg-muted min-w-0 flex-1 truncate text-[0.8125rem]"
                  title={result.url}
                >
                  {result.url}
                </code>
                <Button
                  size="sm"
                  onClick={async () => {
                    await navigator.clipboard.writeText(result.url);
                    setCopied(true);
                  }}
                >
                  {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
                  {copied ? "Copié" : "Copier"}
                </Button>
              </div>
              <p className="text-fg-subtle text-[0.8125rem]">
                Valable jusqu&apos;au {date.format(new Date(result.expiresAt))}. Ce lien ne sera
                plus affiché : copiez-le maintenant.
              </p>
              <Button variant="secondary" className="justify-self-end" onClick={close}>
                Terminé
              </Button>
            </div>
          ) : (
            <form
              className="grid gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                start(async () => {
                  const res = await share({ reportId: report.id, days: Number(days) });
                  if (!res.ok) return setError(res.error);
                  setResult(res);
                });
              }}
            >
              <p className="text-[0.9375rem]">
                <Badge className="mr-2">{KIND[report.kind].title}</Badge>
                du {date.format(new Date(report.createdAt))}
              </p>
              <Field label="Durée de validité" error={error}>
                {(a) => (
                  <Select {...a} value={days} onChange={(e) => setDays(e.target.value)}>
                    <option value="7">7 jours</option>
                    <option value="14">14 jours</option>
                    <option value="30">30 jours</option>
                    <option value="90">90 jours</option>
                  </Select>
                )}
              </Field>
              <Button type="submit" className="justify-self-end" disabled={pending}>
                {pending ? <Loader2 aria-hidden className="animate-spin" /> : <Link2 aria-hidden />}
                Créer le lien
              </Button>
            </form>
          )}
        </DialogContent>
      ) : null}
    </Dialog>
  );
}
