import { describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { audit, verifyAuditChain } from "@/server/audit-log";

describe("journal d'audit immuable", () => {
  it("ajoute des entrées chaînées et vérifiables", async () => {
    await audit({ action: "test.one", metadata: { n: 1 } });
    await audit({ action: "test.two", targetType: "Action", targetId: "abc" });
    const last = await db.auditLog.findMany({ orderBy: { id: "desc" }, take: 2 });
    expect(last[0]?.prevHash).toBe(last[1]?.hash);
    expect(await verifyAuditChain()).toEqual({ ok: true });
  });

  it("reste vérifiable quand Postgres réordonne les clés des métadonnées (jsonb)", async () => {
    // jsonb trie les clés (longueur puis octets) : l'ordre relu diffère de l'ordre écrit.
    await audit({
      action: "test.key-order",
      metadata: {
        sha256: "abc",
        mime: "application/pdf",
        size: 22,
        signature: null,
        nested: { zz: 1, a: [2, { y: 1, b: 2 }] },
      },
    });
    expect(await verifyAuditChain()).toEqual({ ok: true });
  });

  it("refuse UPDATE, DELETE et TRUNCATE au niveau de la base", async () => {
    await audit({ action: "test.immutable" });
    await expect(db.$executeRaw`UPDATE "AuditLog" SET action = 'x'`).rejects.toThrow(/append-only/);
    await expect(db.$executeRaw`DELETE FROM "AuditLog"`).rejects.toThrow(/append-only/);
    await expect(db.$executeRaw`TRUNCATE "AuditLog"`).rejects.toThrow(/append-only/);
  });

  it("supporte des écritures concurrentes sans casser la chaîne", async () => {
    await Promise.all(
      Array.from({ length: 10 }, (_, i) => audit({ action: "test.concurrent", metadata: { i } })),
    );
    expect(await verifyAuditChain()).toEqual({ ok: true });
  });
});
