import { describe, expect, it } from "vitest";
import { buildScenes, type BundleQuestion } from "@/features/audit/bundle";

const q = (id: string, domain: BundleQuestion["domain"], theme: string): BundleQuestion => ({
  id,
  domain,
  theme,
  text: id,
  help: "",
  criticality: 1,
  weight: 1,
  effort: 1,
  action: "",
  indicative: false,
});

describe("buildScenes", () => {
  it("regroupe les thèmes consécutifs, sans couper un thème ni mélanger les domaines", () => {
    const qs = [
      q("a1", "cyber", "A"),
      q("a2", "cyber", "A"),
      q("b1", "cyber", "B"),
      q("c1", "cyber", "C"),
      q("c2", "cyber", "C"),
      q("c3", "cyber", "C"),
      q("d1", "gdpr", "D"),
    ];
    const scenes = buildScenes(qs);
    expect(scenes.map((s) => s.questionIds)).toEqual([
      ["a1", "a2", "b1"],
      ["c1", "c2", "c3"],
      ["d1"],
    ]);
    expect(scenes[0]!.themes).toEqual(["A", "B"]);
    expect(new Set(scenes.flatMap((s) => s.questionIds)).size).toBe(qs.length);
  });
  it("accepte un thème plus long que le maximum", () => {
    const qs = Array.from({ length: 7 }, (_, i) => q(`x${i}`, "cyber", "Long"));
    expect(buildScenes(qs)).toHaveLength(1);
  });
});
