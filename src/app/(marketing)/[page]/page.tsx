import type { Metadata } from "next";
import { FrenchOnlyNotice } from "@/i18n/french-only";
import { notFound } from "next/navigation";
import { getLegalPage, getLegalSlugs } from "@/content/markdown";
import { Prose } from "@/features/marketing/prose";

export const dynamicParams = false;

export function generateStaticParams() {
  return getLegalSlugs().map((page) => ({ page }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ page: string }>;
}): Promise<Metadata> {
  const p = getLegalPage((await params).page);
  return p ? { title: `${p.meta.title} · Kairn`, description: p.meta.description } : {};
}

const fmt = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", dateStyle: "long" });

export default async function LegalPage({ params }: { params: Promise<{ page: string }> }) {
  const page = getLegalPage((await params).page);
  if (!page) notFound();
  return (
    <article
      lang="fr"
      className="container-k pt-36 pb-[var(--space-section)]"
      aria-labelledby="legal-title"
    >
      <FrenchOnlyNotice />
      <h1 id="legal-title" className="text-h1 max-w-[18ch]">
        {page.meta.title}
      </h1>
      <p className="text-fg-subtle mt-5 text-[0.875rem]">
        Mis à jour le {fmt.format(new Date(page.meta.updatedAt))}
      </p>
      <Prose html={page.html} className="mt-10" />
    </article>
  );
}
