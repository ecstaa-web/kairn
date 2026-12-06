import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCtx, requireUser } from "@/server/auth/context";
import { can } from "@/server/rbac";
import { getSectors } from "@/content/load";
import { OnboardingFlow } from "@/features/onboarding/onboarding-flow";
import { TOOL_OPTIONS } from "@/features/onboarding/service";
import { buildBundleFromFiles } from "@/features/audit/referential";
import { bundleQuestions } from "@/features/audit/bundle";
import { completeOnboardingAction } from "./actions";

export const metadata: Metadata = { title: "Bienvenue" };

/** Accueil des comptes sans organisation, selon leur rôle plateforme. */
const PLATFORM_HOME: Partial<Record<string, string>> = {
  PRESCRIBER: "/app/partenaire",
  CONSULTANT: "/app/portefeuille",
  SUPER_ADMIN: "/app/admin",
};

export default async function WelcomePage() {
  const session = await requireUser();
  const ctx = await getCtx();
  if (!ctx) {
    const home = PLATFORM_HOME[session.user.platformRole ?? "CLIENT_OWNER"];
    if (home) redirect(home);
    // Compte sans organisation (prescripteur, consultant sans portefeuille…).
    return (
      <div className="mx-auto max-w-[620px] py-16">
        <h1 className="text-h1">Bienvenue, {session.user.name.split(" ")[0]}.</h1>
        <p className="text-lead mt-4">
          Votre compte n&apos;est rattaché à aucune organisation pour l&apos;instant. Si vous
          attendez une invitation, ouvrez le lien reçu par email ; sinon, contactez votre
          interlocuteur Kairn.
        </p>
        <p className="mt-8">
          <Link href="/" className="text-accent font-[560] hover:underline">
            Retour au site
          </Link>
        </p>
      </div>
    );
  }
  if (ctx.org.status !== "ONBOARDING" || !can(ctx.role, "org:update")) redirect("/app");
  const tools = Array.isArray(ctx.org.tools) ? (ctx.org.tools as string[]) : [];
  return (
    <OnboardingFlow
      initial={{ name: ctx.org.name, sector: ctx.org.sector, headcount: ctx.org.headcount, tools }}
      sectors={getSectors().map((s) => ({ slug: s.slug, name: s.name }))}
      toolOptions={TOOL_OPTIONS}
      firstName={ctx.user.name.split(" ")[0] ?? ""}
      questionCount={bundleQuestions(buildBundleFromFiles()).length}
      complete={completeOnboardingAction}
    />
  );
}
