import type { Metadata } from "next";
import Link from "next/link";
import { Handshake, LineChart, Lock } from "lucide-react";
import { Button } from "@/design-system/components/button";
import { company } from "@/config/company";

export const metadata: Metadata = {
  title: "Prescripteurs · Kairn",
  description:
    "Experts-comptables, réseaux et conseils : recommandez Kairn à vos clients, suivez vos recommandations et vos commissions.",
};

const POINTS = [
  {
    I: Handshake,
    t: "Un lien, c'est tout",
    d: "Votre lien de parrainage mène au diagnostic gratuit. Chaque entreprise qui le suit vous est attribuée, sans cookie ni traceur.",
  },
  {
    I: LineChart,
    t: "Des commissions claires",
    d: "Un pourcentage de l'abonnement de chaque client recommandé, calculé chaque mois et exportable en CSV pour votre comptabilité.",
  },
  {
    I: Lock,
    t: "Le secret de vos clients",
    d: "Vous ne voyez jamais leurs données de conformité, sauf s'ils vous y autorisent explicitement. Ce consentement est tracé et révocable.",
  },
];

export default function PrescribersPage() {
  return (
    <section className="container-k pt-36 pb-[var(--space-section)]" aria-labelledby="presc-title">
      <h1 id="presc-title" className="text-h1 max-w-[18ch]">
        Vos clients vous demandent où ils en sont.
      </h1>
      <p className="text-lead mt-6 max-w-[38rem]">
        Recommandez Kairn : vos clients obtiennent un cap clair, vous gardez la relation et touchez
        une commission récurrente.
      </p>
      <ul className="mt-16 grid gap-5 md:grid-cols-3">
        {POINTS.map(({ I, t, d }) => (
          <li key={t} className="bg-surface-1 shadow-1 rounded-[16px] p-7">
            <I className="text-accent size-6" aria-hidden />
            <h2 className="text-h3 mt-5">{t}</h2>
            <p className="text-fg-muted mt-3 leading-relaxed">{d}</p>
          </li>
        ))}
      </ul>
      <div className="mt-16 flex flex-wrap items-center gap-4">
        <Button asChild size="lg">
          <a href={`mailto:${company.emails.contact}?subject=Devenir%20prescripteur%20Kairn`}>
            Devenir prescripteur
          </a>
        </Button>
        <Button asChild size="lg" variant="ghost">
          <Link href="/connexion">Espace prescripteur</Link>
        </Button>
      </div>
    </section>
  );
}
