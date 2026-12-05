import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { EnrollForm } from "@/features/auth/forms";
import { getSession } from "@/server/auth/session";
import { beginTotpEnrollment } from "@/features/auth/service";
import { totpQrDataUrl, totpUri } from "@/server/auth/totp";

export const metadata: Metadata = {
  title: "Activer la double authentification · Kairn",
  robots: { index: false },
};

export default async function EnrollPage() {
  const session = await getSession();
  if (!session) redirect("/connexion");
  if (session.user.totpEnabledAt)
    redirect(session.mfaVerifiedAt ? "/app" : "/connexion/double-authentification");
  const secret = await beginTotpEnrollment(session.userId);
  const qr = await totpQrDataUrl(totpUri(secret, session.user.email));
  const grouped = secret.match(/.{1,4}/g)?.join(" ") ?? secret;
  return (
    <>
      <h1 className="text-h2">Protégez votre compte.</h1>
      <p className="text-fg-muted mt-3">
        La double authentification est obligatoire pour votre rôle. Scannez ce code avec une
        application d&apos;authentification (par exemple celle de votre gestionnaire de mots de
        passe), puis saisissez le code à 6 chiffres.
      </p>
      <div className="bg-surface-1 shadow-1 mt-8 flex flex-col items-center gap-4 rounded-[16px] p-6">
        {/* eslint-disable-next-line @next/next/no-img-element -- image data: générée côté serveur */}
        <img
          src={qr}
          alt="QR code d'activation de la double authentification"
          width={184}
          height={184}
          className="rounded-[8px] bg-white p-2"
        />
        <div className="text-center">
          <p className="text-fg-muted text-[0.8125rem]">Ou saisissez cette clé :</p>
          <p className="mt-1 font-mono text-[0.9375rem] tracking-wide select-all">{grouped}</p>
        </div>
      </div>
      <div className="mt-8">
        <EnrollForm />
      </div>
    </>
  );
}
