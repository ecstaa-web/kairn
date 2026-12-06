import "server-only";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { parse } from "yaml";
import { z } from "zod";
import { marked } from "marked";
import { company } from "@/config/company";
import { frenchSpacing } from "@/lib/typography";

const ROOT = path.join(process.cwd(), "content");

/**
 * Fichiers Markdown du dépôt (contenu de confiance, relu en revue de code) : en-tête YAML entre
 * « --- », corps en Markdown. Les variables {{company.*}} sont remplacées par la configuration.
 * Le HTML brut est désactivé : seul le Markdown est interprété.
 */
function readMarkdown<T>(
  file: string,
  schema: z.ZodType<T>,
): { meta: T; html: string; text: string } {
  const raw = readFileSync(path.join(ROOT, file), "utf8");
  const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(raw);
  if (!m) throw new Error(`En-tête manquant : ${file}`);
  const meta = schema.parse(parse(m[1]!));
  const body = m[2]!
    .replace(/\{\{company\.(\w+)\}\}/g, (_, k: string) =>
      String((company as Record<string, unknown>)[k] ?? ""),
    )
    .replace(/\{\{email\.(\w+)\}\}/g, (_, k: string) =>
      String((company.emails as Record<string, string>)[k] ?? ""),
    );
  const renderer = new marked.Renderer();
  renderer.html = ({ text }) => escapeHtml(text);
  const html = marked.parse(frenchSpacing(body), { async: false, renderer, gfm: true }) as string;
  return { meta, html, text: body };
}

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

const legalMeta = z.object({
  title: z.string(),
  description: z.string(),
  updatedAt: z.string(),
  draft: z.boolean().default(true),
});
export type LegalPage = { slug: string; meta: z.infer<typeof legalMeta>; html: string };

export function getLegalSlugs(): string[] {
  return readdirSync(path.join(ROOT, "legal"))
    .filter((f) => f.endsWith(".md"))
    .map((f) => f.replace(/\.md$/, ""));
}

export function getLegalPage(slug: string): LegalPage | undefined {
  if (!getLegalSlugs().includes(slug)) return undefined;
  const { meta, html } = readMarkdown(`legal/${slug}.md`, legalMeta);
  return { slug, meta, html };
}

const postMeta = z.object({
  title: z.string(),
  description: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  author: z.string(),
  tags: z.array(z.string()).default([]),
});
export type Post = {
  slug: string;
  meta: z.infer<typeof postMeta>;
  html: string;
  readingMinutes: number;
};

export function getPosts(): Post[] {
  return readdirSync(path.join(ROOT, "blog"))
    .filter((f) => f.endsWith(".md"))
    .map((f) => {
      const slug = f.replace(/\.md$/, "");
      const { meta, html, text } = readMarkdown(`blog/${f}`, postMeta);
      return {
        slug,
        meta: {
          ...meta,
          title: frenchSpacing(meta.title),
          description: frenchSpacing(meta.description),
        },
        html,
        readingMinutes: Math.max(1, Math.round(text.split(/\s+/).length / 220)),
      };
    })
    .sort((a, b) => b.meta.date.localeCompare(a.meta.date));
}

export function getPost(slug: string): Post | undefined {
  return getPosts().find((p) => p.slug === slug);
}
