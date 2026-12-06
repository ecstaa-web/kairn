import type { Metadata } from "next";
import { getT } from "@/i18n/server";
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
  const A = (await getT()).auth;
  const session = await getSession();
  if (session && (mfaRequirement(session.user) === "none" || session.mfaVerifiedAt))
    redirect("/app");
  return (
    <>
      <h1 className="text-h2">{A.loginTitle}</h1>
      <p className="text-fg-muted mt-3">{A.loginLead}</p>
      <div className="mt-10">
        <LoginForm next={suite} notice={reinitialise ? A.resetDone : undefined} />
      </div>
      <p className="text-fg-muted mt-8 text-[0.9375rem]">
        {A.noAccount}{" "}
        <Link href="/diagnostic" className="text-accent font-[560]">
          {A.startDiag}
        </Link>
      </p>
      {env().DEMO_MODE ? <DemoAccounts accounts={DEMO_ACCOUNTS} password={DEMO_PASSWORD} /> : null}
    </>
  );
}
