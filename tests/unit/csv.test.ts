import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "@/lib/csv";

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
