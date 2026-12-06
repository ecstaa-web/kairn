import {
  actionPriority,
  computeScores,
  estimateGain,
  type AnswerValue,
  type ScoringConfig,
} from "@/features/scoring/engine";

export type DiagnosticQuestionDef = {
  id: string;
  domain: string;
  weight: number;
  criticality: 1 | 2 | 3;
  text: string;
  help: string;
  action: string;
};

export type DiagnosticAnswer = Exclude<AnswerValue, "na">;

export type DiagnosticResult = {
  global: number;
  domains: { key: string; score: number | null }[];
  actions: { questionId: string; text: string; domain: string; gain: number }[];
};

/**
 * Évalue un diagnostic public : score global, score par domaine et les trois actions au meilleur
 * rapport gain / effort parmi les réponses non satisfaisantes. Fonction pure.
 */
export function evaluateDiagnostic(
  questions: readonly DiagnosticQuestionDef[],
  answers: Readonly<Record<string, DiagnosticAnswer>>,
  config: ScoringConfig,
): DiagnosticResult {
  const scores = computeScores(questions, answers, config);
  const candidates = questions
    .filter((q) => answers[q.id] !== "yes")
    .map((q) => {
      const gain = estimateGain(questions, answers, q.id, config);
      return { q, gain, priority: actionPriority({ criticality: q.criticality, gain, effort: 1 }) };
    })
    .sort((a, b) => b.priority - a.priority || b.q.criticality - a.q.criticality);

  return {
    global: scores.global ?? 0,
    domains: Object.entries(scores.domains).map(([key, d]) => ({ key, score: d.score })),
    actions: candidates
      .slice(0, 3)
      .map(({ q, gain }) => ({ questionId: q.id, text: q.action, domain: q.domain, gain })),
  };
}
