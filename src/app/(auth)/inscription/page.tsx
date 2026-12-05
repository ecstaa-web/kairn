import type { Metadata } from "next";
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
  const plan = getPlans().plans.find((p) => p.key === offre);
  const refCode = ref && /^[A-Z0-9]{4,16}$/.test(ref) ? ref : undefined;
  return (
    <>
      <h1 className="text-h2">Créer votre espace.</h1>
      <p className="text-fg-muted mt-3">
        Deux minutes, et votre audit peut commencer.{plan ? ` Offre choisie : ${plan.name}.` : ""}
      </p>
      <div className="mt-8">
        <SignupForm
          sectors={getSectors().map(({ slug, name }) => ({ slug, name }))}
          plan={plan?.key}
          refCode={refCode}
          defaults={{ sector: secteur }}
        />
      </div>
      <p className="text-fg-muted mt-8 text-[0.9375rem]">
        Déjà un compte ?{" "}
        <Link href="/connexion" className="text-accent font-[560]">
          Se connecter
        </Link>
      </p>
    </>
  );
}
