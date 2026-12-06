import { describe, expect, it } from "vitest";
import { csvCell, parseCsv, toCsv } from "@/lib/csv";

describe("CSV", () => {
  it("neutralise les formules et échappe séparateurs et guillemets", () => {
    expect(csvCell('=HYPERLINK("http://x")')).toBe(`"'=HYPERLINK(""http://x"")"`);
    expect(csvCell("+33 6")).toBe("'+33 6");
    expect(csvCell("-5")).toBe("'-5");
    expect(csvCell("@SUM")).toBe("'@SUM");
    expect(csvCell("a;b")).toBe('"a;b"');
    expect(csvCell(null)).toBe("");
  });
  it("commence par un BOM et utilise CRLF", () => {
    const out = toCsv(["a", "b"], [[1, "é"]]);
    expect(out.startsWith("﻿a;b\r\n1;é\r\n")).toBe(true);
  });
});

describe("lecture CSV (import)", () => {
  it("détecte le point-virgule, gère guillemets, BOM et CRLF", () => {
    const rows = parseCsv(
      '﻿email;nom\r\n"a@x.example";"Dupont; Jean"\r\nb@x.example;"Il dit ""oui"""\r\n\r\n',
    );
    expect(rows).toEqual([
      ["email", "nom"],
      ["a@x.example", "Dupont; Jean"],
      ["b@x.example", 'Il dit "oui"'],
    ]);
  });
  it("détecte la virgule et accepte un retour à la ligne dans une cellule", () => {
    expect(parseCsv('email,note\na@x.example,"ligne 1\nligne 2"')).toEqual([
      ["email", "note"],
      ["a@x.example", "ligne 1\nligne 2"],
    ]);
  });
  it("relit ce que toCsv écrit", () => {
    const back = parseCsv(toCsv(["a", "b"], [["=SOMME(A1)", "x;y"]]));
    expect(back).toEqual([
      ["a", "b"],
      ["'=SOMME(A1)", "x;y"],
    ]);
  });
});
