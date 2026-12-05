import { describe, expect, it } from "vitest";
import { DatabaseStorage } from "@/server/storage";

describe("stockage en base", () => {
  it("écrit, relit à l'octet près, remplace, supprime ; refuse une clé dangereuse", async () => {
    const s = new DatabaseStorage();
    const bytes = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x00, 0xff, 0x10]);
    await s.put("org1/abc.pdf", bytes, "application/pdf");
    expect((await s.get("org1/abc.pdf")).equals(bytes)).toBe(true);
    await s.put("org1/abc.pdf", Buffer.from("v2"), "application/pdf");
    expect((await s.get("org1/abc.pdf")).toString()).toBe("v2");
    await s.delete("org1/abc.pdf");
    await expect(s.get("org1/abc.pdf")).rejects.toThrow();
    await expect(s.put("../etc/passwd", bytes, "text/plain")).rejects.toThrow(/invalide/);
  });
});
