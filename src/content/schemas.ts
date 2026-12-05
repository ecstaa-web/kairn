import { z } from "zod";

/** Schémas de contenu partagés (sans dépendance serveur : utilisables côté client et en base). */
export const criticality = z.union([z.literal(1), z.literal(2), z.literal(3)]);

export const domainKeys = ["einvoicing", "cyber", "gdpr", "nis2"] as const;
export type DomainKey = (typeof domainKeys)[number];

export const referentialQuestionSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  theme: z.string(),
  text: z.string(),
  help: z.string(),
  criticality,
  weight: z.number().min(0),
  effort: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  action: z.string(),
  evidence: z.string().optional(),
  calendar: z.string().optional(),
});
export type ReferentialQuestion = z.infer<typeof referentialQuestionSchema>;

export const referentialFileSchema = z.object({
  domain: z.enum(domainKeys),
  version: z.union([z.string(), z.number()]).transform(String),
  title: z.string(),
  indicative: z.boolean().default(false),
  sources: z.array(z.string()).min(1),
  questions: z.array(referentialQuestionSchema).min(1),
});
export type ReferentialFile = z.infer<typeof referentialFileSchema>;
