import { describe, expect, it } from "vitest";
import { progressFor } from "@/features/marketing/use-scroll-progress";

const VH = 800;

describe("progressFor", () => {
  it("« top top » → « bottom bottom » : 0 en haut, 1 quand le bas touche le bas de la fenêtre", () => {
    expect(progressFor(0, 2400, VH, "top top", "bottom bottom")).toBe(0);
    expect(progressFor(-800, 2400, VH, "top top", "bottom bottom")).toBe(0.5);
    expect(progressFor(-1600, 2400, VH, "top top", "bottom bottom")).toBe(1);
    expect(progressFor(-3000, 2400, VH, "top top", "bottom bottom")).toBe(1);
    expect(progressFor(400, 2400, VH, "top top", "bottom bottom")).toBe(0);
  });
  it("accepte les pourcentages et le centre", () => {
    // départ quand le haut atteint 60 % de la fenêtre (480 px), arrivée quand le centre atteint le centre
    expect(progressFor(480, 400, VH, "top 60%", "center center")).toBe(0);
    expect(progressFor(200, 400, VH, "top 60%", "center center")).toBe(1);
    expect(progressFor(340, 400, VH, "top 60%", "center center")).toBeCloseTo(0.5);
  });
  it("gère un intervalle vide", () => {
    expect(progressFor(10, 100, VH, "top top", "top top")).toBe(0);
    expect(progressFor(-10, 100, VH, "top top", "top top")).toBe(1);
  });
});
