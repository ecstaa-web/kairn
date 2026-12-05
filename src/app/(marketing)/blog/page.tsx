import type { Metadata } from "next";
import Link from "next/link";
import { getPosts } from "@/content/markdown";

export const metadata: Metadata = { title: "Ressources · Kairn", description: "Guides pratiques de conformité pour les PME : facturation électronique, cybersécurité, RGPD." };

const fmt = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" });

export default function BlogPage() {
  const [first, ...rest] = getPosts();
  return (
    <section className="container-k pb-[var(--space-section)] pt-36" aria-labelledby="blog-title">
      <h1 id="blog-title" className="text-h1">Ressources</h1>
      <p className="text-lead mt-6 max-w-[36rem]">Des guides courts, concrets, datés et sourcés.</p>
      {first ? (
        <Link href={`/blog/${first.slug}`} className="group mt-14 block rounded-[28px] bg-surface-1 p-8 shadow-2 transition-transform duration-[var(--dur-normal)] hover:-translate-y-0.5 sm:p-12">
          <p className="text-accent text-[0.9375rem] font-[600]">{first.meta.tags[0]}</p>
          <h2 className="text-h2 mt-3 max-w-[24ch]">{first.meta.title}</h2>
          <p className="text-fg-muted mt-4 max-w-[40rem]">{first.meta.description}</p>
          <p className="text-fg-subtle mt-6 text-[0.875rem]">
            <time dateTime={first.meta.date}>{fmt.format(new Date(first.meta.date))}</time> · {first.readingMinutes} min de lecture
          </p>
        </Link>
      ) : null}
      <ul className="mt-5 grid gap-5 md:grid-cols-2">
        {rest.map((p) => (
          <li key={p.slug}>
            <Link href={`/blog/${p.slug}`} className="block h-full rounded-[16px] bg-surface-1 p-7 shadow-1 transition-transform duration-[var(--dur-normal)] hover:-translate-y-0.5">
              <p className="text-accent text-[0.875rem] font-[600]">{p.meta.tags[0]}</p>
              <h2 className="text-h3 mt-2">{p.meta.title}</h2>
              <p className="text-fg-muted mt-3">{p.meta.description}</p>
              <p className="text-fg-subtle mt-5 text-[0.875rem]">
                <time dateTime={p.meta.date}>{fmt.format(new Date(p.meta.date))}</time> · {p.readingMinutes} min
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
