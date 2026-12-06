import type { Metadata } from "next";
import { Button } from "@/design-system/components/button";
import { unsubscribe, verifyUnsubscribeToken } from "@/server/email/unsubscribe";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "Désinscription · Kairn", robots: { index: false } };

async function confirm(formData: FormData) {
  "use server";
  const email = verifyUnsubscribeToken(String(formData.get("t") ?? ""));
  if (!email) redirect("/desinscription?etat=invalide");
  await unsubscribe(email, "page");
  redirect("/desinscription?etat=ok");
}

export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ t?: string; etat?: string }>;
}) {
  const { t, etat } = await searchParams;
  const valid = t ? verifyUnsubscribeToken(t) !== null : false;
  return (
    <section className="container-k grid min-h-[70svh] place-items-center pt-36 pb-24">
      <div className="max-w-[34rem] text-center">
        {etat === "ok" ? (
          <>
            <h1 className="text-h2">C&apos;est fait.</h1>
            <p className="text-lead mt-4">
              Vous ne recevrez plus nos emails de conseils. Les emails liés à votre compte
              (sécurité, facturation) restent envoyés.
            </p>
          </>
        ) : valid ? (
          <form action={confirm}>
            <h1 className="text-h2">Se désinscrire</h1>
            <p className="text-lead mt-4">
              Confirmez pour ne plus recevoir les emails de conseils et d&apos;actualités de Kairn.
            </p>
            <input type="hidden" name="t" value={t} />
            <Button type="submit" className="mt-8">
              Confirmer la désinscription
            </Button>
          </form>
        ) : (
          <>
            <h1 className="text-h2">Lien invalide</h1>
            <p className="text-lead mt-4">
              Ce lien de désinscription n&apos;est pas valide. Écrivez-nous à l&apos;adresse
              indiquée dans la politique de confidentialité.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
