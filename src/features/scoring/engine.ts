/**
 * Moteur de scoring Kairn — fonction pure, sans dépendance.
 *
 * - Chaque réponse vaut : oui 1, partiel 0,5, non 0, « je ne sais pas » 0 (prudence), N/A exclue.
 * - Poids effectif d'une question = poids × multiplicateur de criticité (1 → 1, 2 → 1,5, 3 → 2).
 * - Score d'un domaine = arrondi(100 × Σ(poids effectif × valeur) / Σ poids effectifs).
 * - Une question critique (criticité 3) à « non » ou « je ne sais pas » plafonne son domaine.
 * - Score global = moyenne des domaines évalués, pondérée par les poids de domaine.
 * - Domaine sans question applicable ou sans réponse → null (exclu du global).
 * Les paramètres vivent dans content/scoring.yaml.
 */
export type AnswerValue = "yes" | "partial" | "no" | "unknown" | "na";
export type Criticality = 1 | 2 | 3;

export type ScoringQuestion = {
  id: string;
  domain: string;
  weight: number;
  criticality: Criticality;
};

export type ScoringConfig = {
  answerValues: Record<Exclude<AnswerValue, "na">, number>;
  criticalityMultiplier: Record<Criticality, number>;
  domainWeights: Record<string, number>;
  /** Plafond (0–100) d'un domaine dont une question critique est en échec. */
  criticalCap: number;
};

export const DEFAULT_SCORING: ScoringConfig = {
  answerValues: { yes: 1, partial: 0.5, no: 0, unknown: 0 },
  criticalityMultiplier: { 1: 1, 2: 1.5, 3: 2 },
  domainWeights: {},
  criticalCap: 60,
};

export type DomainResult = {
  score: number | null;
  answered: number;
  applicable: number;
  total: number;
  criticalFailures: number;
};
export type ScoreResult = {
  global: number | null;
  domains: Record<string, DomainResult>;
  completion: number;
};

const clampRound = (n: number) => Math.round(Math.max(0, Math.min(100, n)));

function isScored(v: unknown, config: ScoringConfig): v is Exclude<AnswerValue, "na"> {
  return typeof v === "string" && v in config.answerValues;
}

export function computeScores(
  questions: readonly ScoringQuestion[],
  answers: Readonly<Record<string, AnswerValue | undefined>>,
  config: ScoringConfig = DEFAULT_SCORING,
): ScoreResult {
  const acc = new Map<
    string,
    { num: number; den: number; answered: number; applicable: number; total: number; crit: number }
  >();
  let answeredTotal = 0;

  for (const q of questions) {
    const d = acc.get(q.domain) ?? {
      num: 0,
      den: 0,
      answered: 0,
      applicable: 0,
      total: 0,
      crit: 0,
    };
    acc.set(q.domain, d);
    d.total += 1;
    const a = answers[q.id];
    if (a === "na") {
      d.answered += 1;
      answeredTotal += 1;
      continue;
    }
    if (!isScored(a, config)) continue;
    d.answered += 1;
    d.applicable += 1;
    answeredTotal += 1;
    const w = Math.max(0, q.weight) * config.criticalityMultiplier[q.criticality];
    d.num += w * config.answerValues[a];
    d.den += w;
    if (q.criticality === 3 && config.answerValues[a] === 0) d.crit += 1;
  }

  const domains: Record<string, DomainResult> = {};
  let gNum = 0;
  let gDen = 0;
  for (const [key, d] of acc) {
    let score: number | null = d.den > 0 ? clampRound((100 * d.num) / d.den) : null;
    if (score !== null && d.crit > 0) score = Math.min(score, config.criticalCap);
    domains[key] = {
      score,
      answered: d.answered,
      applicable: d.applicable,
      total: d.total,
      criticalFailures: d.crit,
    };
    if (score !== null) {
      const dw = config.domainWeights[key] ?? 1;
      gNum += dw * score;
      gDen += dw;
    }
  }

  return {
    global: gDen > 0 ? clampRound(gNum / gDen) : null,
    domains,
    completion: questions.length ? answeredTotal / questions.length : 0,
  };
}

/** Points gagnés sur le score global si la question passait à « oui ». */
export function estimateGain(
  questions: readonly ScoringQuestion[],
  answers: Readonly<Record<string, AnswerValue | undefined>>,
  questionId: string,
  config: ScoringConfig = DEFAULT_SCORING,
): number {
  const before = computeScores(questions, answers, config).global ?? 0;
  const after = computeScores(questions, { ...answers, [questionId]: "yes" }, config).global ?? 0;
  return Math.max(0, after - before);
}

/** Priorité d'une action : criticité × gain / effort (effort 1 = rapide, 3 = lourd). */
export function actionPriority({
  criticality,
  gain,
  effort,
}: {
  criticality: number;
  gain: number;
  effort: number;
}): number {
  return (criticality * gain) / Math.max(1, effort);
}
