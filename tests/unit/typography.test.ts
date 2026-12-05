import { describe, expect, it } from "vitest";
import { deepFrenchSpacing, frenchSpacing } from "@/lib/typography";

describe("frenchSpacing", () => {
  it("rend insécables les espaces avant ? ! ; :", () => {
    expect(frenchSpacing("Prêt ? Oui ! Ceci ; cela : fin")).toBe("Prêt ? Oui ! Ceci ; cela : fin");
  });
  it("traite les guillemets français", () => {
    expect(frenchSpacing("« Kairn Vérifié »")).toBe("« Kairn Vérifié »");
  });
  it("ne touche pas aux URL ni aux heures", () => {
    expect(frenchSpacing("https://exemple.fr 10:30")).toBe("https://exemple.fr 10:30");
  });
  it("parcourt les structures", () => {
    expect(deepFrenchSpacing({ a: ["Où ?"], n: 3 })).toEqual({ a: ["Où ?"], n: 3 });
  });
});

describe("deepFrenchSpacing et valeurs non textuelles", () => {
  it("conserve les dates intactes", () => {
    const d = new Date("2026-09-01T00:00:00Z");
    const out = deepFrenchSpacing({ date: d, title: "Échéance : réception" });
    expect(out.date).toBeInstanceOf(Date);
    expect(out.date.getTime()).toBe(d.getTime());
  });
});
