import type { Metadata } from "next";
import Link from "next/link";
import { Handshake, LineChart, Lock } from "lucide-react";
import { Button } from "@/design-system/components/button";
import { company } from "@/config/company";
import { getPageTexts } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { p } = await getPageTexts();
  return { title: p.prescribers.metaTitle, description: p.prescribers.metaDescription };
}

const ICONS = [Handshake, LineChart, Lock];

export default async function PrescribersPage() {
  const { p } = await getPageTexts();
  const L = p.prescribers;
  return (
    <section className="container-k pt-36 pb-[var(--space-section)]" aria-labelledby="presc-title">
      <h1 id="presc-title" className="text-h1 max-w-[18ch]">
        {L.title}
      </h1>
      <p className="text-lead mt-6 max-w-[38rem]">{L.lead}</p>
      <ul className="mt-16 grid gap-5 md:grid-cols-3">
        {L.points.map(({ t, d }, i) => {
          const I = ICONS[i] ?? Handshake;
          return (
            <li key={t} className="bg-surface-1 shadow-1 rounded-[16px] p-7">
              <I className="text-accent size-6" aria-hidden />
              <h2 className="text-h3 mt-5">{t}</h2>
              <p className="text-fg-muted mt-3 leading-relaxed">{d}</p>
            </li>
          );
        })}
      </ul>
      <div className="mt-16 flex flex-wrap items-center gap-4">
        <Button asChild size="lg">
          <a href={`mailto:${company.emails.contact}?subject=Devenir%20prescripteur%20Kairn`}>
            {L.become}
          </a>
        </Button>
        <Button asChild size="lg" variant="ghost">
          <Link href="/connexion">{L.space}</Link>
        </Button>
      </div>
    </section>
  );
}
