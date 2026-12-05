import Link from "next/link";
import { AlertTriangle, Lock } from "lucide-react";

/** Rappel discret mais permanent en cas d'impayé ; explicite en lecture seule. */
export function BillingBanner({
  state,
  canManage,
}: {
  state: "past_due" | "suspended";
  canManage: boolean;
}) {
  const suspended = state === "suspended";
  const Icon = suspended ? Lock : AlertTriangle;
  return (
    <div
      role="status"
      className={`mx-auto mb-6 flex max-w-[1240px] flex-wrap items-center gap-x-4 gap-y-2 rounded-[16px] px-5 py-3.5 text-[0.9375rem] ${suspended ? "bg-crit-soft" : "bg-warn-soft"}`}
    >
      <Icon aria-hidden className={`size-4 shrink-0 ${suspended ? "text-crit" : "text-warn"}`} />
      <p className="min-w-0 flex-1">
        {suspended
          ? "Espace en lecture seule : tout reste consultable et exportable, mais plus rien n'est modifiable jusqu'à la régularisation du paiement."
          : "Le dernier paiement de l'abonnement a échoué. Votre espace reste accessible ; une mise à jour du moyen de paiement suffit."}
      </p>
      {canManage ? (
        <Link href="/app/abonnement" className="font-[600] underline underline-offset-4">
          {suspended ? "Régulariser" : "Mettre à jour le paiement"}
        </Link>
      ) : (
        <span className="text-fg-muted text-[0.875rem]">
          Prévenez le dirigeant de l&apos;organisation.
        </span>
      )}
    </div>
  );
}
