import { z } from "zod";
import { referentialFileSchema, type DomainKey, type ReferentialQuestion } from "@/content/schemas";
import type { AnswerValue, ScoringQuestion } from "@/features/scoring/engine";

/**
 * « Socle Kairn » : les référentiels de chaque domaine publiés ensemble, figés en base dans une
 * ReferentialVersion. Un audit pointe toujours vers une version figée : modifier un fichier YAML
 * ne change jamais rétroactivement un audit en cours.
 */
export const BUNDLE_KEY = "kairn";

export const bundleSchema = z.object({
  key: z.literal(BUNDLE_KEY),
  version: z.string(),
  domains: z.array(referentialFileSchema).min(1),
});
export type ReferentialBundle = z.infer<typeof bundleSchema>;

export type BundleQuestion = ReferentialQuestion & { domain: DomainKey; indicative: boolean };

export const ANSWER_VALUES = [
  "yes",
  "partial",
  "no",
  "unknown",
  "na",
] as const satisfies readonly AnswerValue[];
export const answerValueSchema = z.enum(ANSWER_VALUES);

export const ANSWER_LABEL: Record<AnswerValue, string> = {
  yes: "Oui",
  partial: "En partie",
  no: "Non",
  unknown: "Je ne sais pas",
  na: "Non concerné",
};

/** Réponses qui appellent une action corrective. */
export const NEEDS_ACTION: ReadonlySet<AnswerValue> = new Set(["no", "partial", "unknown"]);

export function bundleQuestions(bundle: ReferentialBundle): BundleQuestion[] {
  return bundle.domains.flatMap((d) =>
    d.questions.map((q) => ({ ...q, domain: d.domain, indicative: d.indicative })),
  );
}

/** Questions vues par le moteur de score (le poids de chaque domaine, NIS2 compris, vient de scoring.yaml). */
export function scoringQuestions(bundle: ReferentialBundle): ScoringQuestion[] {
  return bundleQuestions(bundle).map((q) => ({
    id: q.id,
    domain: q.domain,
    weight: q.weight,
    criticality: q.criticality,
  }));
}

/** Contrôle d'intégrité : identifiants uniques sur l'ensemble du socle. */
export function assertUniqueIds(bundle: ReferentialBundle): void {
  const seen = new Set<string>();
  for (const q of bundleQuestions(bundle)) {
    if (seen.has(q.id)) throw new Error(`Identifiant de question en double : ${q.id}`);
    seen.add(q.id);
  }
}

/** Sérialisation canonique (clés triées) pour un checksum stable. */
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

export type Scene = { key: string; domain: DomainKey; themes: string[]; questionIds: string[] };

/**
 * Découpe l'audit en scènes courtes : on regroupe des thèmes consécutifs d'un même domaine
 * jusqu'à 3 à 5 questions par scène, sans jamais couper un thème.
 */
export function buildScenes(questions: readonly BundleQuestion[], min = 3, max = 5): Scene[] {
  const scenes: Scene[] = [];
  const byDomain = new Map<DomainKey, BundleQuestion[]>();
  for (const q of questions) byDomain.set(q.domain, [...(byDomain.get(q.domain) ?? []), q]);
  for (const [domain, qs] of byDomain) {
    const themes: { theme: string; ids: string[] }[] = [];
    for (const q of qs) {
      const last = themes.at(-1);
      if (last && last.theme === q.theme) last.ids.push(q.id);
      else themes.push({ theme: q.theme, ids: [q.id] });
    }
    let current: Scene | null = null;
    for (const t of themes) {
      if (
        current &&
        current.questionIds.length >= min &&
        current.questionIds.length + t.ids.length > max
      ) {
        scenes.push(current);
        current = null;
      }
      current ??= { key: `${domain}-${scenes.length + 1}`, domain, themes: [], questionIds: [] };
      current.themes.push(t.theme);
      current.questionIds.push(...t.ids);
    }
    if (current) scenes.push(current);
  }
  return scenes;
}
