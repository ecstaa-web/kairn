import { describe, expect, it } from "vitest";
import {
  computeScores,
  estimateGain,
  actionPriority,
  DEFAULT_SCORING,
  type ScoringQuestion,
} from "@/features/scoring/engine";

const q = (
  id: string,
  domain: string,
  weight = 1,
  criticality: 1 | 2 | 3 = 1,
): ScoringQuestion => ({ id, domain, weight, criticality });

const QS = [
  q("a1", "cyber", 1, 3),
  q("a2", "cyber", 1, 1),
  q("b1", "gdpr", 2, 2),
  q("b2", "gdpr", 1, 1),
];

describe("computeScores", () => {
  it("donne 100 quand tout est conforme", () => {
    const r = computeScores(QS, { a1: "yes", a2: "yes", b1: "yes", b2: "yes" });
    expect(r.global).toBe(100);
    expect(r.domains.cyber?.score).toBe(100);
  });

  it("donne 0 quand rien n'est conforme", () => {
    const r = computeScores(QS, { a1: "no", a2: "no", b1: "no", b2: "no" });
    expect(r.global).toBe(0);
  });

  it("pondère par poids × criticité", () => {
    // cyber : a1 (w=1×2=2) oui, a2 (w=1×1=1) non → 2/3 = 67
    const r = computeScores(QS, { a1: "yes", a2: "no" });
    expect(r.domains.cyber?.score).toBe(67);
  });

  it("compte « partiel » pour moitié", () => {
    const r = computeScores([q("x", "cyber")], { x: "partial" });
    expect(r.global).toBe(50);
  });

  it("exclut les N/A ; domaine entièrement N/A → null et exclu du global", () => {
    const r = computeScores(QS, { a1: "na", a2: "na", b1: "yes", b2: "yes" });
    expect(r.domains.cyber?.score).toBeNull();
    expect(r.global).toBe(100);
  });

  it("traite « je ne sais pas » comme non conforme (prudence)", () => {
    const r = computeScores([q("x", "cyber")], { x: "unknown" });
    expect(r.global).toBe(0);
  });

  it("ignore les réponses manquantes mais les reflète dans la complétude", () => {
    const r = computeScores(QS, { a1: "yes" });
    expect(r.domains.cyber?.score).toBe(100);
    expect(r.domains.gdpr?.score).toBeNull();
    expect(r.completion).toBeCloseTo(0.25);
  });

  it("aucune réponse → score global null", () => {
    expect(computeScores(QS, {}).global).toBeNull();
  });

  it("plafonne un domaine si une question critique est à « non »", () => {
    const qs = [
      q("crit", "cyber", 1, 3),
      ...Array.from({ length: 10 }, (_, i) => q(`o${i}`, "cyber", 1, 1)),
    ];
    const answers = Object.fromEntries([
      ["crit", "no"],
      ...Array.from({ length: 10 }, (_, i) => [`o${i}`, "yes"]),
    ]);
    const r = computeScores(qs, answers);
    expect(r.domains.cyber?.score).toBe(DEFAULT_SCORING.criticalCap);
    expect(r.domains.cyber?.criticalFailures).toBe(1);
  });

  it("ignore les questions de poids 0", () => {
    const r = computeScores([q("z", "cyber", 0), q("y", "cyber", 1)], { z: "no", y: "yes" });
    expect(r.global).toBe(100);
  });

  it("applique les poids de domaines au score global", () => {
    const r = computeScores(
      QS,
      { a1: "yes", a2: "yes", b1: "no", b2: "no" },
      { ...DEFAULT_SCORING, domainWeights: { cyber: 3, gdpr: 1 } },
    );
    expect(r.global).toBe(75);
  });

  it("borne et arrondit les scores entre 0 et 100", () => {
    const r = computeScores([q("x", "cyber", 3), q("y", "cyber", 7)], { x: "partial", y: "yes" });
    expect(r.global).toBe(85);
    expect(Number.isInteger(r.global)).toBe(true);
  });

  it("ignore une valeur de réponse inconnue", () => {
    const r = computeScores([q("x", "cyber")], { x: "peut-être" as never });
    expect(r.global).toBeNull();
  });
});

describe("estimateGain / actionPriority", () => {
  it("estime le gain en points de passer une réponse à « oui »", () => {
    const answers = { a1: "no", a2: "yes", b1: "yes", b2: "yes" } as const;
    expect(estimateGain(QS, answers, "a1")).toBeGreaterThan(0);
    expect(estimateGain(QS, answers, "a2")).toBe(0);
  });
  it("priorise criticité × gain / effort", () => {
    expect(actionPriority({ criticality: 3, gain: 10, effort: 1 })).toBeGreaterThan(
      actionPriority({ criticality: 1, gain: 10, effort: 3 }),
    );
    expect(actionPriority({ criticality: 2, gain: 0, effort: 1 })).toBe(0);
  });
});
