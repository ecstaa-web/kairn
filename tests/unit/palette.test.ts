import { describe, expect, it } from "vitest";
import {
  fold,
  isTypingTarget,
  searchPalette,
  type PaletteEntry,
} from "@/features/app-shell/palette";

const entries: PaletteEntry[] = [
  { id: "cockpit", label: "Cockpit", group: "Aller à", href: "/app" },
  { id: "plan", label: "Plan d'action", group: "Aller à", href: "/app/plan" },
  { id: "evidence", label: "Preuves", group: "Aller à", keywords: "justificatifs fichiers" },
  { id: "trust", label: "Page de confiance", group: "Aller à", keywords: "trust center" },
  { id: "journal", label: "Journal d'audit", group: "Espaces Kairn" },
  { id: "audit", label: "Audit", group: "Aller à" },
];

describe("palette de commandes", () => {
  it("ignore casse et accents", () => {
    expect(fold("  Électricité ")).toBe("electricite");
    expect(searchPalette(entries, "COCK")[0]!.id).toBe("cockpit");
  });

  it("classe le début de libellé avant le reste", () => {
    expect(searchPalette(entries, "audit").map((e) => e.id)).toEqual(["audit", "journal"]);
  });

  it("cherche aussi dans les mots-clés et par initiales", () => {
    expect(searchPalette(entries, "justif")[0]!.id).toBe("evidence");
    expect(searchPalette(entries, "trust")[0]!.id).toBe("trust");
    expect(searchPalette(entries, "pda")[0]!.id).toBe("plan");
  });

  it("requête vide : tout, dans l'ordre ; aucune correspondance : rien", () => {
    expect(searchPalette(entries, "").map((e) => e.id)).toEqual(entries.map((e) => e.id));
    expect(searchPalette(entries, "zzz")).toEqual([]);
  });

  it("ne capte pas les frappes dans un champ", () => {
    expect(isTypingTarget({ tagName: "INPUT" } as unknown as EventTarget)).toBe(true);
    expect(isTypingTarget({ tagName: "BUTTON" } as unknown as EventTarget)).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
  });
});
