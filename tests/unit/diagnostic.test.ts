import { describe, expect, it } from "vitest";
import { evaluateDiagnostic, type DiagnosticQuestionDef } from "@/features/diagnostic/evaluate";
import { DEFAULT_SCORING } from "@/features/scoring/engine";

const q = (
  id: string,
  domain: string,
  criticality: 1 | 2 | 3,
  weight = 1,
): DiagnosticQuestionDef => ({
  id,
  domain,
  weight,
  criticality,
  text: id,
  help: "",
  action: `Action ${id}`,
});
const QS = [
  q("a", "cyber", 3, 2),
  q("b", "cyber", 1),
  q("c", "gdpr", 2),
  q("d", "gdpr", 1),
  q("e", "einvoicing", 3),
];
const config = { ...DEFAULT_SCORING, domainWeights: { cyber: 1.5, gdpr: 1, einvoicing: 1.2 } };

describe("evaluateDiagnostic", () => {
  it("tout à oui : 100 et aucune action", () => {
    const r = evaluateDiagnostic(
      QS,
      Object.fromEntries(QS.map((x) => [x.id, "yes" as const])),
      config,
    );
    expect(r.global).toBe(100);
    expect(r.actions).toHaveLength(0);
  });
  it("propose au plus trois actions, la plus rentable d'abord", () => {
    const r = evaluateDiagnostic(QS, { a: "no", b: "no", c: "no", d: "partial", e: "no" }, config);
    expect(r.actions).toHaveLength(3);
    const gains = r.actions.map((x) => x.gain);
    expect(gains.every((g) => g >= 0)).toBe(true);
    // Les questions critiques (criticité 3) passent avant une question mineure.
    expect(r.actions.map((x) => x.questionId)).not.toContain("b");
  });
  it("donne un score par domaine", () => {
    const r = evaluateDiagnostic(
      QS,
      { a: "yes", b: "yes", c: "no", d: "no", e: "partial" },
      config,
    );
    expect(r.domains.find((d) => d.key === "cyber")?.score).toBe(100);
    expect(r.domains.find((d) => d.key === "gdpr")?.score).toBe(0);
  });
});
