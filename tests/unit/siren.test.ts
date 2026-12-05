import { describe, expect, it } from "vitest";
import { isValidSiren, normalizeSiren } from "@/lib/siren";

describe("SIREN", () => {
  it("accepte des SIREN valides (clé de Luhn)", () => {
    expect(isValidSiren("732829320")).toBe(true);
    expect(isValidSiren("552100554")).toBe(true);
    expect(isValidSiren("443061841")).toBe(true);
  });
  it("tolère espaces et tirets", () => {
    expect(isValidSiren("732 829 320")).toBe(true);
    expect(normalizeSiren(" 732-829-320 ")).toBe("732829320");
  });
  it("refuse une mauvaise clé", () => {
    expect(isValidSiren("732829321")).toBe(false);
  });
  it("refuse un mauvais format", () => {
    for (const v of ["", "12345678", "1234567890", "abcdefghi", "73282932O"]) {
      expect(isValidSiren(v)).toBe(false);
    }
  });
  it("refuse 000000000", () => {
    expect(isValidSiren("000000000")).toBe(false);
  });
  it("accepte le SIREN de La Poste (clé de Luhn standard)", () => {
    expect(isValidSiren("356000000")).toBe(true);
  });
});
