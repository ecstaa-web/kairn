import type { Metadata } from "next";
import { ResetForm } from "@/features/auth/forms";

export const metadata: Metadata = {
  title: "Nouveau mot de passe · Kairn",
  robots: { index: false },
  referrer: "no-referrer",
};

export default async function ResetPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <>
      <h1 className="text-h2">Nouveau mot de passe.</h1>
      <p className="text-fg-muted mt-3">
        Toutes vos sessions ouvertes seront fermées par sécurité.
      </p>
      <div className="mt-10">
        <ResetForm token={token} />
      </div>
    </>
  );
}
