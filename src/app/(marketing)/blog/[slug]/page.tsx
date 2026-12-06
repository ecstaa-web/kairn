import type { Metadata } from "next";
import { FrenchOnlyNotice } from "@/i18n/french-only";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPost, getPosts } from "@/content/markdown";
import { Prose } from "@/features/marketing/prose";
import { Button } from "@/design-system/components/button";
import { Disclaimer } from "@/design-system/components/disclaimer";

export const dynamicParams = false;

export function generateStaticParams() {
  return getPosts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const p = getPost((await params).slug);
  return p
    ? {
        title: `${p.meta.title} · Kairn`,
        description: p.meta.description,
        openGraph: { type: "article", publishedTime: p.meta.date },
      }
    : {};
}

const fmt = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", dateStyle: "long" });

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const post = getPost((await params).slug);
  if (!post) notFound();
  return (
    <article
      lang="fr"
      className="container-k pt-36 pb-[var(--space-section)]"
      aria-labelledby="post-title"
    >
      <FrenchOnlyNotice />
      <Link href="/blog" className="text-fg-muted hover:text-fg text-[0.875rem]">
        Ressources
      </Link>
      <h1 id="post-title" className="text-h1 mt-5 max-w-[20ch]">
        {post.meta.title}
      </h1>
      <p className="text-lead mt-6 max-w-[40rem]">{post.meta.description}</p>
      <p className="text-fg-subtle mt-6 text-[0.875rem]">
        {post.meta.author} ·{" "}
        <time dateTime={post.meta.date}>{fmt.format(new Date(post.meta.date))}</time> ·{" "}
        {post.readingMinutes} min de lecture
      </p>
      <Prose html={post.html} className="mt-12" />
      <Disclaimer kind="regulatoryDraft" className="mt-12" />
      <div className="bg-surface-1 shadow-2 mt-16 max-w-[42rem] rounded-[28px] p-8">
        <h2 className="text-h3">Où en êtes-vous ?</h2>
        <p className="text-fg-muted mt-2">
          Dix questions, trois minutes, votre score et vos trois actions prioritaires.
        </p>
        <Button asChild className="mt-6">
          <Link href="/diagnostic">Faire mon diagnostic gratuit</Link>
        </Button>
      </div>
    </article>
  );
}
