import { describe, expect, it } from "vitest";
import {
  getDiagnostic,
  getPlans,
  getRegulatoryCalendar,
  getScoringConfig,
  getSectors,
  getStats,
} from "@/content/load";

describe("contenus versionnés", () => {
  it("se chargent et respectent leur schéma", () => {
    expect(getDiagnostic().questions).toHaveLength(10);
    expect(getPlans().plans.length).toBeGreaterThanOrEqual(3);
    expect(getScoringConfig().criticalCap).toBeGreaterThan(0);
    expect(getStats().every((s) => s.url.startsWith("https://"))).toBe(true);
    expect(getRegulatoryCalendar().length).toBeGreaterThan(0);
  });
  it("met en avant les 3 secteurs prioritaires", () => {
    const top = getSectors()
      .filter((s) => s.priority === 1)
      .map((s) => s.slug)
      .sort();
    expect(top).toEqual(["btp", "comptabilite", "industrie"]);
  });
  it("les offres couvrent 10 à 250 salariés sans trou", () => {
    const plans = [...getPlans().plans].sort((a, b) => a.headcount.min - b.headcount.min);
    expect(plans[0]?.headcount.min).toBe(10);
    expect(plans.at(-1)?.headcount.max).toBe(250);
    for (let i = 1; i < plans.length; i++)
      expect(plans[i]!.headcount.min).toBe(plans[i - 1]!.headcount.max + 1);
  });
  it("aucune échéance non vérifiée n'est présentée comme certaine", () => {
    for (const e of getRegulatoryCalendar())
      if (e.date === null) expect(e.status).toBe("hypothesis");
  });
});
