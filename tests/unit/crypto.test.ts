import { describe, expect, it } from "vitest";
import { decrypt, encrypt, hashIp, signedToken, verifySignedToken } from "@/server/security/crypto";

describe("chiffrement au repos", () => {
  it("chiffre et déchiffre", () => {
    const c = encrypt("JBSWY3DPEHPK3PXP");
    expect(c).not.toContain("JBSWY3DPEHPK3PXP");
    expect(decrypt(c)).toBe("JBSWY3DPEHPK3PXP");
  });
  it("produit un chiffré différent à chaque appel (IV aléatoire)", () => {
    expect(encrypt("a")).not.toBe(encrypt("a"));
  });
  it("détecte une altération", () => {
    const c = encrypt("secret");
    const parts = c.split(".");
    parts[3] = Buffer.from("autre chose").toString("base64url");
    expect(() => decrypt(parts.join("."))).toThrow();
  });
});

describe("jetons signés", () => {
  it("vérifie un jeton valide et renvoie son empreinte", () => {
    const { token, tokenHash } = signedToken();
    expect(verifySignedToken(token)).toBe(tokenHash);
  });
  it("refuse un jeton falsifié", () => {
    const { token } = signedToken();
    expect(verifySignedToken(token.replace(/.$/, (c) => (c === "A" ? "B" : "A")))).toBeNull();
    expect(verifySignedToken("nimportequoi")).toBeNull();
  });
});

describe("pseudonymisation IP", () => {
  it("est stable et ne contient pas l'IP", () => {
    expect(hashIp("203.0.113.7")).toBe(hashIp("203.0.113.7"));
    expect(hashIp("203.0.113.7")).not.toContain("203");
    expect(hashIp(null)).toBeNull();
  });
});
