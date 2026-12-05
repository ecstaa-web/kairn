import { describe, expect, it } from "vitest";
import { planPricing } from "@/features/billing/pricing";

const plan = { key: "pilotage", monthly: 550, setup: 2200 };

describe("tarification", () => {
  it("mensuel : prix catalogue, frais d'installation à part", () => {
    expect(planPricing(plan, "month", 2)).toEqual({
      recurringCents: 55_000,
      setupCents: 220_000,
      monthlyEquivalentCents: 55_000,
      yearlyCents: 660_000,
    });
  });

  it("annuel : deux mois offerts, montant facturé exact (pas d'arrondi mensuel multiplié)", () => {
    const p = planPricing(plan, "year", 2);
    expect(p.recurringCents).toBe(550_000);
    expect(p.yearlyCents).toBe(550_000);
    expect(p.monthlyEquivalentCents).toBe(45_833);
  });

  it("refuse un intervalle ou une remise incohérents", () => {
    expect(() => planPricing(plan, "week" as never, 2)).toThrow();
    expect(() => planPricing(plan, "year", 12)).toThrow();
  });
});
