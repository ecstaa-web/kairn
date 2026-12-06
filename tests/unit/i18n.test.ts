import { describe, expect, it } from "vitest";
import { resolveLocale } from "@/i18n/config";
import { DICTS } from "@/i18n/dict";
import { PAGE_TEXTS } from "@/i18n/pages";
import { getDiagnostic, getPlans, getSectors, getStats, overlay } from "@/content/load";

/** Chemins des feuilles d'un dictionnaire (les tableaux comptent comme une feuille avec leur longueur). */
function shape(o: unknown, prefix = ""): string[] {
  if (typeof o === "function") return [`${prefix}()`];
  if (Array.isArray(o))
    return [`${prefix}[${o.length}]`, ...o.flatMap((v, i) => shape(v, `${prefix}.${i}`))];
  if (o && typeof o === "object")
    return Object.entries(o).flatMap(([k, v]) => shape(v, prefix ? `${prefix}.${k}` : k));
  return [prefix];
}

describe("langues", () => {
  it("les textes des pages secondaires ont la même forme dans les trois langues", () => {
    expect(shape(PAGE_TEXTS.en)).toEqual(shape(PAGE_TEXTS.fr));
    expect(shape(PAGE_TEXTS.it)).toEqual(shape(PAGE_TEXTS.fr));
  });

  it("choix enregistré, puis navigateur, puis français", () => {
    expect(resolveLocale("it", "en-GB,en;q=0.9")).toBe("it");
    expect(resolveLocale(undefined, "de-DE,en;q=0.8,fr;q=0.5")).toBe("en");
    expect(resolveLocale(undefined, "it-IT")).toBe("it");
    expect(resolveLocale("xx", "de,es;q=0.9")).toBe("fr");
    expect(resolveLocale(undefined, null)).toBe("fr");
    expect(resolveLocale(undefined, "en;q=0, fr;q=0.4")).toBe("fr");
  });

  it("les trois dictionnaires ont exactement la même forme et aucun texte vide", () => {
    const ref = shape(DICTS.fr);
    for (const l of ["en", "it"] as const) {
      expect(shape(DICTS[l])).toEqual(ref);
      expect(JSON.stringify(DICTS[l])).not.toMatch(/""/);
    }
  });

  it("une traduction de contenu ne remplace que les textes", () => {
    expect(
      overlay(
        { id: "a", n: 2, t: "Bonjour", l: [{ x: "un" }, { x: "deux" }] },
        { n: "9", t: "Hello", l: [{ x: "one" }] },
      ),
    ).toEqual({
      id: "a",
      n: 2,
      t: "Hello",
      l: [{ x: "one" }, { x: "deux" }],
    });
  });

  it("contenus traduits : mêmes identifiants, chiffres et pondérations", () => {
    for (const l of ["en", "it"] as const) {
      const fr = getDiagnostic("fr");
      const tr = getDiagnostic(l);
      expect(tr.questions.map((q) => [q.id, q.weight, q.criticality])).toEqual(
        fr.questions.map((q) => [q.id, q.weight, q.criticality]),
      );
      expect(tr.questions[0]!.text).not.toBe(fr.questions[0]!.text);
      expect(getPlans(l).plans.map((p) => p.monthly)).toEqual(
        getPlans("fr").plans.map((p) => p.monthly),
      );
      expect(getStats(l).map((s) => s.value)).toEqual(getStats("fr").map((s) => s.value));
      const sectors = getSectors(l);
      expect(sectors.map((s) => s.slug).sort()).toEqual(
        getSectors("fr")
          .map((s) => s.slug)
          .sort(),
      );
      for (const s of sectors)
        expect(s.title).not.toBe(getSectors("fr").find((f) => f.slug === s.slug)!.title);
    }
    expect(getDiagnostic("en").questions[3]!.text).toMatch(/two-factor/);
    expect(getSectors("it").find((s) => s.slug === "btp")!.name).toBe("Edilizia");
  });
});
