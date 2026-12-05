import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { TotpForm } from "@/features/auth/forms";
import { getSession } from "@/server/auth/session";
import { logoutAction } from "@/app/(auth)/actions";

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
  return (
    <>
      <h1 className="text-h2">Vérification en deux étapes.</h1>
      <p className="text-fg-muted mt-3">
        Ouvrez votre application d&apos;authentification et saisissez le code affiché pour Kairn.
      </p>
      <div className="mt-10">
        <TotpForm next={suite} />
      </div>
      <form action={logoutAction} className="mt-6">
        <button className="text-fg-muted hover:text-fg text-[0.875rem]">Se déconnecter</button>
      </form>
    </>
  );
}
