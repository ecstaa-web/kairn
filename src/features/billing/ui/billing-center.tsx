"use client";

import { useId, useState, useTransition } from "react";
import { motion } from "motion/react";
import {
  AlertTriangle,
  Check,
  CreditCard,
  ExternalLink,
  FileDown,
  Loader2,
  Lock,
} from "lucide-react";
import { Button } from "@/design-system/components/button";
import { Card } from "@/design-system/components/card";
import { Badge, StatusPill, type Health } from "@/design-system/components/status";
import { EmptyState } from "@/design-system/components/empty-state";
import { useToast } from "@/design-system/components/toast";
import { cn } from "@/lib/cn";

type Price = {
  recurringCents: number;
  setupCents: number;
  monthlyEquivalentCents: number;
  yearlyCents: number;
};
type PlanView = {
  key: string;
  name: string;
  pitch: string;
  features: string[];
  headcount: string;
  month: Price;
  year: Price;
};
type Invoice = {
  id: string;
  number: string | null;
  amountCents: number;
  currency: string;
  issuedAt: string;
  hostedUrl: string | null;
  pdfUrl: string | null;
};
type Result = { ok: true; url: string } | { ok: false; error: string };

const STATUS: Record<string, { label: string; health: Health }> = {
  ACTIVE: { label: "Actif", health: "ok" },
  TRIALING: { label: "Période d'essai", health: "ok" },
  PAST_DUE: { label: "Paiement en attente", health: "warn" },
  SUSPENDED: { label: "Suspendu", health: "crit" },
  CANCELED: { label: "Résilié", health: "neutral" },
  INCOMPLETE: { label: "Souscription non finalisée", health: "neutral" },
};

const eur = (cents: number, currency = "eur") =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: currency.toUpperCase(),
    maximumFractionDigits: cents % 100 ? 2 : 0,
  }).format(cents / 100);
const date = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  day: "numeric",
  month: "long",
  year: "numeric",
});

export function BillingCenter(props: {
  status: string | null;
  planName: string | null;
  interval: "month" | "year";
  currentPeriodEnd: string | null;
  pastDueSince: string | null;
  suspended: boolean;
  hasCustomer: boolean;
  plans: PlanView[];
  freeMonths: number;
  invoices: Invoice[];
  canManage: boolean;
  configured: boolean;
  isDemo: boolean;
  returned: "success" | "cancel" | null;
  checkout: (i: { planKey: string; interval: string }) => Promise<Result>;
  portal: () => Promise<Result>;
}) {
  const { toast } = useToast();
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const live =
    props.status && ["ACTIVE", "TRIALING", "PAST_DUE", "SUSPENDED"].includes(props.status);
  const status = props.suspended ? STATUS.SUSPENDED! : props.status ? STATUS[props.status] : null;

  const go = (key: string, run: () => Promise<Result>) => {
    setBusy(key);
    start(async () => {
      const res = await run();
      if (res.ok) {
        window.location.assign(res.url);
        return;
      }
      setBusy(null);
      toast({ kind: "error", title: "Paiement indisponible", description: res.error });
    });
  };

  return (
    <div className="grid grid-cols-1 gap-8">
      {props.returned === "success" ? (
        <Notice tone="ok">
          Merci ! Le paiement est confirmé par Stripe en quelques secondes : rechargez la page si le
          statut n&apos;a pas encore changé.
        </Notice>
      ) : props.returned === "cancel" ? (
        <Notice tone="neutral">Paiement interrompu, rien n&apos;a été prélevé.</Notice>
      ) : null}
      {!props.configured ? (
        <Notice tone="neutral">
          Paiement en ligne non configuré sur cette instance : ajoutez une clé Stripe{" "}
          <strong>de test</strong> (<code>sk_test_…</code>) pour l&apos;activer. Aucun paiement réel
          n&apos;est possible.
        </Notice>
      ) : null}

      <Card className="grid gap-5 p-6 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <p className="text-fg-subtle text-[0.8125rem] font-[560] tracking-wide uppercase">
            Offre actuelle
          </p>
          <h2 className="text-h2 mt-1">
            {live && props.planName ? props.planName : "Aucun abonnement"}
          </h2>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {status ? <StatusPill health={status.health}>{status.label}</StatusPill> : null}
            {live ? (
              <Badge>
                {props.interval === "year" ? "Facturation annuelle" : "Facturation mensuelle"}
              </Badge>
            ) : null}
            {props.isDemo ? <Badge>Organisation de démonstration</Badge> : null}
          </div>
          <p className="text-fg-muted mt-3 text-[0.9375rem]">
            {props.suspended
              ? "Espace en lecture seule : vos données restent consultables et exportables. Régularisez le paiement pour tout débloquer."
              : props.status === "PAST_DUE" && props.pastDueSince
                ? `Le dernier prélèvement a échoué le ${date.format(new Date(props.pastDueSince))}. Mettez à jour votre moyen de paiement pour éviter le passage en lecture seule.`
                : props.currentPeriodEnd && live
                  ? `Prochaine échéance le ${date.format(new Date(props.currentPeriodEnd))}.`
                  : "Choisissez une offre ci-dessous : paiement sécurisé par Stripe, sans engagement au-delà de la période en cours."}
          </p>
        </div>
        {props.canManage && props.hasCustomer && live ? (
          <Button
            variant={props.status === "PAST_DUE" || props.suspended ? "primary" : "secondary"}
            disabled={pending || !props.configured}
            onClick={() => go("portal", props.portal)}
          >
            {busy === "portal" ? (
              <Loader2 aria-hidden className="animate-spin" />
            ) : (
              <CreditCard aria-hidden />
            )}
            {props.status === "PAST_DUE" || props.suspended
              ? "Régulariser le paiement"
              : "Gérer le paiement"}
            <ExternalLink aria-hidden className="opacity-60" />
          </Button>
        ) : null}
      </Card>

      {!live ? (
        <PlanPicker
          {...props}
          busy={busy}
          pending={pending}
          onChoose={(planKey, interval) => go(planKey, () => props.checkout({ planKey, interval }))}
        />
      ) : null}

      <section aria-labelledby="invoices-title" className="grid gap-4">
        <h2 id="invoices-title" className="text-h3">
          Factures
        </h2>
        {props.invoices.length === 0 ? (
          <Card>
            <EmptyState
              title="Aucune facture"
              description="Vos factures apparaîtront ici dès le premier paiement, téléchargeables en PDF."
            />
          </Card>
        ) : (
          <Card className="divide-border divide-y p-0">
            {props.invoices.map((i) => (
              <div key={i.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4">
                <div className="min-w-[180px] flex-1">
                  <p className="font-[600]">{i.number ?? "Facture"}</p>
                  <p className="text-fg-subtle text-[0.8125rem]">
                    {date.format(new Date(i.issuedAt))}
                  </p>
                </div>
                <p className="tabular font-[600]">{eur(i.amountCents, i.currency)} TTC</p>
                <div className="flex gap-2">
                  {i.pdfUrl ? (
                    <Button asChild variant="outline" size="sm">
                      <a href={i.pdfUrl} target="_blank" rel="noopener noreferrer">
                        <FileDown aria-hidden /> PDF
                      </a>
                    </Button>
                  ) : null}
                  {i.hostedUrl ? (
                    <Button asChild variant="ghost" size="sm">
                      <a href={i.hostedUrl} target="_blank" rel="noopener noreferrer">
                        Voir <ExternalLink aria-hidden />
                      </a>
                    </Button>
                  ) : null}
                </div>
              </div>
            ))}
          </Card>
        )}
      </section>
      <p className="text-fg-subtle flex items-start gap-2 text-[0.8125rem]">
        <Lock aria-hidden className="mt-0.5 size-3.5 shrink-0" />
        Les données de carte sont saisies chez Stripe et ne transitent jamais par Kairn. Montants
        hors taxes ; la TVA est calculée au paiement.
      </p>
    </div>
  );
}

function PlanPicker({
  plans,
  freeMonths,
  canManage,
  configured,
  busy,
  pending,
  onChoose,
}: {
  plans: PlanView[];
  freeMonths: number;
  canManage: boolean;
  configured: boolean;
  busy: string | null;
  pending: boolean;
  onChoose: (planKey: string, interval: "month" | "year") => void;
}) {
  const [interval, setInterval] = useState<"month" | "year">("month");
  const groupId = useId();
  return (
    <section aria-labelledby={`${groupId}-title`} className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id={`${groupId}-title`} className="text-h3">
          Choisir une offre
        </h2>
        <div
          role="radiogroup"
          aria-label="Rythme de facturation"
          className="bg-surface-2 inline-flex rounded-full p-1"
        >
          {(
            [
              ["month", "Mensuel"],
              ["year", `Annuel, ${freeMonths} mois offerts`],
            ] as const
          ).map(([v, l]) => (
            <button
              key={v}
              role="radio"
              aria-checked={interval === v}
              onClick={() => setInterval(v)}
              className={cn(
                "relative rounded-full px-4 py-2 text-[0.875rem] font-[560] transition-colors",
                interval === v ? "text-accent-fg" : "text-fg-muted hover:text-fg",
              )}
            >
              {interval === v ? (
                <motion.span
                  layoutId={`${groupId}-pill`}
                  className="bg-accent absolute inset-0 rounded-full"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              ) : null}
              <span className="relative">{l}</span>
            </button>
          ))}
        </div>
      </div>
      <ul className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {plans.map((p, i) => {
          const price = p[interval];
          return (
            <li key={p.key}>
              <Card
                spotlight
                className={cn(
                  "flex h-full flex-col p-6",
                  i === 0 && "shadow-[0_0_0_1.5px_var(--accent),var(--shadow-2)]",
                )}
              >
                {i === 0 ? (
                  <Badge className="mb-3 self-start">Votre tranche d&apos;effectif</Badge>
                ) : null}
                <h3 className="text-h3">{p.name}</h3>
                <p className="text-fg-subtle text-[0.8125rem]">{p.headcount}</p>
                <p className="mt-5 flex items-baseline gap-1.5">
                  <span className="text-[2.25rem] leading-none font-[680] tracking-[-0.03em]">
                    {eur(price.monthlyEquivalentCents)}
                  </span>
                  <span className="text-fg-muted text-[0.875rem]">HT / mois</span>
                </p>
                <p className="text-fg-subtle mt-2 text-[0.8125rem]">
                  {interval === "year" ? `Facturé ${eur(price.yearlyCents)} HT par an. ` : ""}
                  Installation {eur(price.setupCents)} HT, une fois.
                </p>
                <p className="mt-4 text-[0.9375rem]">{p.pitch}</p>
                <ul className="mt-4 grid gap-2 text-[0.875rem]">
                  {p.features.map((f) => (
                    <li key={f} className="flex gap-2">
                      <Check aria-hidden className="text-accent mt-0.5 size-4 shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
                {canManage ? (
                  <Button
                    className="mt-auto w-full"
                    style={{ marginTop: 24 }}
                    variant={i === 0 ? "primary" : "secondary"}
                    disabled={pending || !configured}
                    onClick={() => onChoose(p.key, interval)}
                  >
                    {busy === p.key ? <Loader2 aria-hidden className="animate-spin" /> : null}
                    Souscrire à {p.name}
                  </Button>
                ) : null}
              </Card>
            </li>
          );
        })}
      </ul>
      {!canManage ? (
        <p className="text-fg-muted text-[0.9375rem]">
          Seul un dirigeant peut souscrire pour l&apos;organisation.
        </p>
      ) : null}
    </section>
  );
}

function Notice({
  tone,
  children,
}: {
  tone: "ok" | "neutral" | "warn";
  children: React.ReactNode;
}) {
  return (
    <div
      role="status"
      className={cn(
        "flex items-start gap-3 rounded-[16px] px-5 py-4 text-[0.9375rem]",
        tone === "ok" ? "bg-ok-soft" : tone === "warn" ? "bg-warn-soft" : "bg-surface-2",
      )}
    >
      {tone === "warn" ? (
        <AlertTriangle aria-hidden className="text-warn mt-0.5 size-4 shrink-0" />
      ) : null}
      <div>{children}</div>
    </div>
  );
}
