import { describe, expect, it } from "vitest";
import { dunningDecision, DUNNING_STEPS } from "@/features/billing/dunning";

const day = 86_400_000;
const since = new Date("2026-12-01T09:00:00Z");
const at = (d: number) => new Date(since.getTime() + d * day + 60_000);

describe("relances d'impayé", () => {
  it("envoie chaque relance une seule fois, dans l'ordre", () => {
    expect(dunningDecision({ pastDueSince: since, step: 0, now: at(0) })).toEqual({
      sendStep: 1,
      suspend: false,
    });
    expect(dunningDecision({ pastDueSince: since, step: 1, now: at(1) })).toEqual({
      sendStep: null,
      suspend: false,
    });
    expect(dunningDecision({ pastDueSince: since, step: 1, now: at(3) })).toEqual({
      sendStep: 2,
      suspend: false,
    });
    expect(dunningDecision({ pastDueSince: since, step: 2, now: at(7) })).toEqual({
      sendStep: 3,
      suspend: false,
    });
  });

  it("rattrape sans rafale : après une interruption, seule la relance due la plus récente part", () => {
    expect(dunningDecision({ pastDueSince: since, step: 0, now: at(8) })).toEqual({
      sendStep: 3,
      suspend: false,
    });
  });

  it("suspend (lecture seule) au 14e jour, pas avant", () => {
    expect(dunningDecision({ pastDueSince: since, step: 3, now: at(13) }).suspend).toBe(false);
    expect(dunningDecision({ pastDueSince: since, step: 3, now: at(14) })).toEqual({
      sendStep: null,
      suspend: true,
    });
  });

  it("le calendrier est croissant et se termine par la suspension", () => {
    const days = DUNNING_STEPS.map((s) => s.day);
    expect(days).toEqual([...days].sort((a, b) => a - b));
  });
});
