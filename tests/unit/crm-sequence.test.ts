import { describe, expect, it } from "vitest";
import { fillTemplate, nextSequenceStep, type SequenceLead } from "@/features/crm/sequence";

const day = 86_400_000;
const created = new Date("2026-11-01T09:00:00Z");
const lead = (over: Partial<SequenceLead> = {}): SequenceLead => ({
  createdAt: created,
  stage: "NEW",
  marketingOptIn: true,
  unsubscribedAt: null,
  sequenceStep: 0,
  ...over,
});
const at = (days: number) => new Date(created.getTime() + days * day);

describe("séquence de suivi des prospects", () => {
  it("envoie chaque étape à son échéance, une seule fois", () => {
    expect(nextSequenceStep(lead(), at(1))).toBeNull();
    expect(nextSequenceStep(lead(), at(2))?.step).toBe(1);
    expect(nextSequenceStep(lead({ sequenceStep: 1 }), at(5))).toBeNull();
    expect(nextSequenceStep(lead({ sequenceStep: 1 }), at(6))?.step).toBe(2);
    expect(nextSequenceStep(lead({ sequenceStep: 2 }), at(13))?.step).toBe(3);
    expect(nextSequenceStep(lead({ sequenceStep: 3 }), at(60))).toBeNull();
  });
  it("n'envoie rien sans consentement, après désinscription ou sur la liste de suppression", () => {
    expect(nextSequenceStep(lead({ marketingOptIn: false }), at(30))).toBeNull();
    expect(nextSequenceStep(lead({ unsubscribedAt: at(1) }), at(30))).toBeNull();
    expect(nextSequenceStep(lead(), at(30), true)).toBeNull();
  });
  it("s'arrête dès qu'un échange commercial a lieu", () => {
    for (const stage of ["MEETING", "QUOTE", "WON", "LOST"] as const)
      expect(nextSequenceStep(lead({ stage }), at(30))).toBeNull();
    expect(nextSequenceStep(lead({ stage: "CONTACTED" }), at(30))?.step).toBe(1);
  });
  it("ne remplace que les deux variables prévues", () => {
    expect(
      fillTemplate("{{prenom}} / {{ entreprise }} / {{autre}}", {
        prenom: "Léa",
        entreprise: "ACME",
      }),
    ).toBe("Léa / ACME / {{autre}}");
  });
});
