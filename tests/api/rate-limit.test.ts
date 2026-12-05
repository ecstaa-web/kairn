import { describe, expect, it } from "vitest";
import { rateLimit } from "@/server/security/rate-limit";

describe("limitation de débit", () => {
  it("bloque au-delà de la limite puis se réinitialise", async () => {
    const key = `t:${Date.now()}`;
    for (let i = 0; i < 3; i++) expect((await rateLimit(key, 3, 200)).allowed).toBe(true);
    expect((await rateLimit(key, 3, 200)).allowed).toBe(false);
    await new Promise((r) => setTimeout(r, 250));
    expect((await rateLimit(key, 3, 200)).allowed).toBe(true);
  });
  it("est atomique sous concurrence", async () => {
    const key = `c:${Date.now()}`;
    const results = await Promise.all(Array.from({ length: 20 }, () => rateLimit(key, 5, 60_000)));
    expect(results.filter((r) => r.allowed)).toHaveLength(5);
  });
});
