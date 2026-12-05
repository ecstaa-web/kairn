import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { LocalStorage } from "@/server/storage";

describe("stockage local", () => {
  it("écrit, lit et supprime", async () => {
    const s = new LocalStorage(await mkdtemp(path.join(tmpdir(), "kairn-")));
    await s.put("org/abc/file.pdf", Buffer.from("x"), "application/pdf");
    expect((await s.get("org/abc/file.pdf")).toString()).toBe("x");
    await s.delete("org/abc/file.pdf");
    await expect(s.get("org/abc/file.pdf")).rejects.toThrow();
  });
  it("refuse la traversée de répertoire", async () => {
    const s = new LocalStorage(await mkdtemp(path.join(tmpdir(), "kairn-")));
    await expect(s.put("../evil", Buffer.from("x"), "text/plain")).rejects.toThrow();
    await expect(s.get("a/../../etc/passwd")).rejects.toThrow();
  });
});
