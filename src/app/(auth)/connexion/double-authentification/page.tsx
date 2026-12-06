import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { TotpForm } from "@/features/auth/forms";
import { getSession } from "@/server/auth/session";
import { logoutAction } from "@/app/(auth)/actions";
import { demoTotpCode, secondsUntilFreshCode } from "@/server/auth/totp";
import { decrypt } from "@/server/security/crypto";
import { env } from "@/config/env";
import { DEMO_TOTP_SECRET } from "@/config/demo";

export const metadata: Metadata = {
  title: "Double authentification · Kairn",
  robots: { index: false },
};

export default async function TotpPage({
  searchParams,
}: {
  searchParams: Promise<{ suite?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/connexion");
  if (!session.user.totpEnabledAt) redirect("/connexion/double-authentification/activer");
  if (session.mfaVerifiedAt) redirect("/app");
  const { suite } = await searchParams;
  const demoCode = await demoTotpCode(
    session.user.totpSecretEnc,
    env().DEMO_MODE,
    DEMO_TOTP_SECRET,
    decrypt,
  );
  // Anti-rejeu : le code de ce pas de 30 s a déjà servi, il faut attendre le suivant.
  const waitSeconds = demoCode ? secondsUntilFreshCode(session.user.totpLastStep) : 0;
  return (
    <>
      <h1 className="text-h2">Vérification en deux étapes.</h1>
      <p className="text-fg-muted mt-3">
        Ouvrez votre application d&apos;authentification et saisissez le code affiché pour Kairn.
      </p>
      {demoCode && waitSeconds > 0 ? (
        <p className="bg-surface-2/60 border-border mt-6 rounded-[12px] border px-4 py-3 text-[0.875rem]">
          Démonstration : le code actuel vient d&apos;être utilisé. Rechargez la page dans{" "}
          {waitSeconds} s pour obtenir le suivant.
        </p>
      ) : demoCode ? (
        <p className="bg-surface-2/60 border-border mt-6 rounded-[12px] border px-4 py-3 text-[0.875rem]">
          Démonstration : code actuel{" "}
          <strong className="font-mono text-[1rem] tracking-[0.2em] tabular-nums">
            {demoCode}
          </strong>{" "}
          (compte fictif, valable 30 secondes).
        </p>
      ) : null}
      <div className="mt-10">
        <TotpForm next={suite} />
      </div>
      <form action={logoutAction} className="mt-6">
        <button className="text-fg-muted hover:text-fg text-[0.875rem]">Se déconnecter</button>
      </form>
    </>
  );
}
