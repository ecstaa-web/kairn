import "server-only";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { parse } from "yaml";
import { z } from "zod";
import { DEFAULT_SCORING, type ScoringConfig } from "@/features/scoring/engine";
import { deepFrenchSpacing } from "@/lib/typography";

const ROOT = path.join(process.cwd(), "content");
const cache = new Map<string, unknown>();

/** Lit et valide un fichier de contenu (YAML ou JSON). Mis en cache en production. */
function load<T>(file: string, schema: z.ZodType<T>): T {
  if (process.env.NODE_ENV === "production" && cache.has(file)) return cache.get(file) as T;
  const raw = readFileSync(path.join(ROOT, file), "utf8");
  const data = file.endsWith(".json") ? JSON.parse(raw) : parse(raw);
  const parsed = schema.safeParse(data);
  if (!parsed.success)
    throw new Error(
      `Contenu invalide (${file}) : ${parsed.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`,
    );
  const data2 = deepFrenchSpacing(parsed.data);
  cache.set(file, data2);
  return data2;
}

import {
  criticality,
  domainKeys,
  referentialFileSchema,
  type ReferentialFile,
} from "@/content/schemas";
export {
  domainKeys,
  type DomainKey,
  type ReferentialFile,
  type ReferentialQuestion,
} from "@/content/schemas";

const scoringSchema = z.object({
  version: z.union([z.string(), z.number()]).transform(String),
  answerValues: z.object({
    yes: z.number(),
    partial: z.number(),
    no: z.number(),
    unknown: z.number(),
  }),
  criticalityMultiplier: z.record(z.string(), z.number()),
  criticalCap: z.number().min(0).max(100),
  domainWeights: z.record(z.string(), z.number().min(0)),
  domains: z.record(z.string(), z.object({ label: z.string(), short: z.string() })),
  levels: z.array(z.object({ key: z.string(), label: z.string(), min: z.number() })),
});
export type ScoringFile = z.infer<typeof scoringSchema>;

export function getScoringFile(): ScoringFile {
  return load("scoring.yaml", scoringSchema);
}

export function getScoringConfig(): ScoringConfig {
  const f = getScoringFile();
  return {
    answerValues: f.answerValues,
    criticalityMultiplier: {
      1: f.criticalityMultiplier["1"] ?? 1,
      2: f.criticalityMultiplier["2"] ?? 1.5,
      3: f.criticalityMultiplier["3"] ?? 2,
    },
    domainWeights: f.domainWeights,
    criticalCap: f.criticalCap ?? DEFAULT_SCORING.criticalCap,
  };
}

const diagnosticSchema = z.object({
  version: z.union([z.string(), z.number()]).transform(String),
  questions: z
    .array(
      z.object({
        id: z.string(),
        domain: z.enum(domainKeys),
        weight: z.number().min(0),
        criticality,
        text: z.string(),
        help: z.string(),
        action: z.string(),
      }),
    )
    .length(10),
});
export type DiagnosticQuestion = z.infer<typeof diagnosticSchema>["questions"][number];

export function getDiagnostic() {
  return load("diagnostic.yaml", diagnosticSchema);
}

const planSchema = z.object({
  currency: z.string(),
  annualDiscountMonths: z.number().int().min(0).max(6),
  plans: z.array(
    z.object({
      key: z.string(),
      name: z.string(),
      headcount: z.object({ min: z.number().int(), max: z.number().int() }),
      monthly: z.number().positive(),
      setup: z.number().nonnegative(),
      highlighted: z.boolean().optional(),
      pitch: z.string(),
      features: z.array(z.string()),
    }),
  ),
});
export type PlansFile = z.infer<typeof planSchema>;
export type Plan = PlansFile["plans"][number];

export function getPlans(): PlansFile {
  return load("plans.yaml", planSchema);
}

const statsSchema = z.object({
  items: z.array(
    z.object({
      key: z.string(),
      value: z.number(),
      unit: z.string(),
      label: z.string(),
      source: z.string(),
      url: z.url(),
      publishedAt: z.string(),
      retrievedAt: z.string(),
    }),
  ),
});
export type Stat = z.infer<typeof statsSchema>["items"][number];

export function getStats(): Stat[] {
  return load("stats.json", statsSchema).items;
}

const calendarSchema = z.object({
  events: z.array(
    z.object({
      key: z.string(),
      domain: z.enum(domainKeys),
      date: z.union([z.string(), z.date(), z.null()]).transform((d) => (d ? new Date(d) : null)),
      title: z.string(),
      status: z.enum(["verified", "hypothesis"]),
      appliesTo: z.object({ maxHeadcount: z.number().optional() }).optional(),
      source: z.url(),
    }),
  ),
});
export type RegulatoryEvent = z.infer<typeof calendarSchema>["events"][number];

export function getRegulatoryCalendar(): RegulatoryEvent[] {
  return load("regulatory-calendar.yaml", calendarSchema).events;
}

const sectorSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string(),
  priority: z.number().int(),
  title: z.string(),
  lead: z.string(),
  stakes: z.array(z.object({ title: z.string(), text: z.string() })).min(1),
  example: z.object({
    company: z.string(),
    headcount: z.number(),
    before: z.number(),
    after: z.number(),
    weeks: z.number(),
  }),
  testimonial: z.object({ quote: z.string(), author: z.string() }).optional(),
});
export type Sector = z.infer<typeof sectorSchema>;

export function getSectors(): Sector[] {
  const files = readdirSync(path.join(ROOT, "sectors")).filter((f) => f.endsWith(".yaml"));
  return files
    .map((f) => load(`sectors/${f}`, sectorSchema))
    .sort((a, b) => a.priority - b.priority || a.name.localeCompare(b.name, "fr"));
}

export function getSector(slug: string): Sector | undefined {
  return getSectors().find((s) => s.slug === slug);
}

/** Référentiels par domaine (content/referentials/*.yaml), dans l'ordre canonique des domaines. */
export function getReferentialFiles(): ReferentialFile[] {
  const files = readdirSync(path.join(ROOT, "referentials")).filter((f) => f.endsWith(".yaml"));
  return files
    .map((f) => load(`referentials/${f}`, referentialFileSchema))
    .sort((a, b) => domainKeys.indexOf(a.domain) - domainKeys.indexOf(b.domain));
}
