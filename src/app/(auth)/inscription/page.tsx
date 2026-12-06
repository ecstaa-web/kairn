import type { Metadata } from "next";
import { getLocale, getT } from "@/i18n/server";
import Link from "next/link";
import { getPlans, getSectors } from "@/content/load";
import { SignupForm } from "@/features/auth/forms";

export const metadata: Metadata = {
  title: "Créer mon espace · Kairn",
  description: "Créez l'espace Kairn de votre entreprise en deux minutes.",
};

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ offre?: string; ref?: string; secteur?: string }>;
}) {
  const { offre, ref, secteur } = await searchParams;
  const locale = await getLocale();
  const A = (await getT()).auth;
  const plan = getPlans().plans.find((p) => p.key === offre);
  const refCode = ref && /^[A-Z0-9]{4,16}$/.test(ref) ? ref : undefined;
  return (
    <>
      <h1 className="text-h2">{A.signupTitle}</h1>
      <p className="text-fg-muted mt-3">
        {A.signupLead}
        {plan ? ` ${A.planChosen} ${plan.name}.` : ""}
      </p>
      <div className="mt-8">
        <SignupForm
          sectors={getSectors(locale).map(({ slug, name }) => ({ slug, name }))}
          plan={plan?.key}
          refCode={refCode}
          defaults={{ sector: secteur }}
        />
      </div>
      <p className="text-fg-muted mt-8 text-[0.9375rem]">
        {A.hasAccount}{" "}
        <Link href="/connexion" className="text-accent font-[560]">
          {A.signIn}
        </Link>
      </p>
    </>
  );
}
