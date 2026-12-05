import type { Metadata } from "next";
import Link from "next/link";
import { ForgotForm } from "@/features/auth/forms";

export const metadata: Metadata = {
  title: "Mot de passe oublié · Kairn",
  robots: { index: false },
};

export default function ForgotPage() {
  return (
    <>
      <h1 className="text-h2">Mot de passe oublié.</h1>
      <p className="text-fg-muted mt-3">
        Indiquez votre adresse : nous vous envoyons un lien pour en choisir un nouveau.
      </p>
      <div className="mt-10">
        <ForgotForm />
      </div>
      <Link
        href="/connexion"
        className="text-fg-muted hover:text-fg mt-8 inline-block text-[0.9375rem]"
      >
        Retour à la connexion
      </Link>
    </>
  );
}
