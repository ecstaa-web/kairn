import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/features/auth/forms";
import { getSession } from "@/server/auth/session";
import { mfaRequirement } from "@/server/auth/authenticate";
import { env } from "@/config/env";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/config/demo";
import { DemoAccounts } from "@/features/demo/demo-accounts";

export const metadata: Metadata = { title: "Connexion · Kairn", robots: { index: false } };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ suite?: string; reinitialise?: string }>;
}) {
  const { suite, reinitialise } = await searchParams;
  const session = await getSession();
  if (session && (mfaRequirement(session.user) === "none" || session.mfaVerifiedAt))
    redirect("/app");
  return (
    <>
      <h1 className="text-h2">Bon retour.</h1>
      <p className="text-fg-muted mt-3">Connectez-vous à votre espace Kairn.</p>
      <div className="mt-10">
        <LoginForm
          next={suite}
          notice={
            reinitialise ? "Mot de passe modifié. Connectez-vous avec le nouveau." : undefined
          }
        />
      </div>
      <p className="text-fg-muted mt-8 text-[0.9375rem]">
        Pas encore de compte ?{" "}
        <Link href="/diagnostic" className="text-accent font-[560]">
          Commencer par le diagnostic gratuit
        </Link>
      </p>
      {env().DEMO_MODE ? <DemoAccounts accounts={DEMO_ACCOUNTS} password={DEMO_PASSWORD} /> : null}
    </>
  );
}
