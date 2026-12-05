import type { Metadata } from "next";
import Link from "next/link";
import { findInvitation } from "@/features/team/service";
import { getSession } from "@/server/auth/session";
import { InvitationForm } from "@/features/auth/forms";
import { ROLE_LABELS } from "@/server/rbac";

export const metadata: Metadata = { title: "Invitation", robots: { index: false } };

export default async function InvitationPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [inv, session] = await Promise.all([findInvitation(token), getSession()]);
  if (!inv) {
    return (
      <div>
        <h1 className="text-h1">Invitation expirée.</h1>
        <p className="text-lead mt-4">
          Ce lien n&apos;est plus valide : il a déjà servi, a été remplacé ou a dépassé sept jours.
          Demandez une nouvelle invitation à votre dirigeant.
        </p>
        <p className="mt-8">
          <Link href="/connexion" className="text-accent font-[560] hover:underline">
            Se connecter
          </Link>
        </p>
      </div>
    );
  }
  const mismatch = session && session.user.email !== inv.email;
  return (
    <div>
      <h1 className="text-h1">Rejoindre {inv.organization.name}.</h1>
      <p className="text-lead mt-4">
        Vous êtes invité en tant que {ROLE_LABELS[inv.role].toLowerCase()} sur l&apos;espace de
        conformité de {inv.organization.name}.
      </p>
      <div className="mt-8">
        {mismatch ? (
          <p
            role="alert"
            className="text-crit bg-crit-soft rounded-[10px] px-4 py-3 text-[0.9375rem] font-[540]"
          >
            Cette invitation est destinée à {inv.email}. Déconnectez-vous puis rouvrez ce lien.
          </p>
        ) : (
          <InvitationForm
            token={token}
            email={inv.email}
            loggedInAs={session ? session.user.email : null}
          />
        )}
      </div>
      {!session ? (
        <p className="text-fg-muted mt-6 text-[0.9375rem]">
          Déjà un compte avec cette adresse ?{" "}
          <Link
            href={`/connexion?suite=${encodeURIComponent("/app")}`}
            className="text-accent font-[560] hover:underline"
          >
            Connectez-vous
          </Link>
          , puis rouvrez ce lien.
        </p>
      ) : null}
    </div>
  );
}
