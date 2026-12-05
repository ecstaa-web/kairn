import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { authenticate } from "@/server/auth/authenticate";
import { hashPassword } from "@/server/auth/password";
import { resetDb } from "../support/db";

const PASSWORD = "une phrase de passe 2026";

describe("authenticate()", () => {
  beforeEach(async () => {
    await resetDb();
    await db.user.create({
      data: {
        email: "dirigeant@exemple.test",
        name: "D",
        passwordHash: await hashPassword(PASSWORD),
      },
    });
    await db.user.create({
      data: {
        email: "consultant@exemple.test",
        name: "C",
        platformRole: "CONSULTANT",
        passwordHash: await hashPassword(PASSWORD),
      },
    });
  });

  it("connecte avec les bons identifiants (email insensible à la casse)", async () => {
    const r = await authenticate(" Dirigeant@Exemple.test ", PASSWORD, "ip1");
    expect(r.ok && r.mfa).toBe("none");
  });

  it("renvoie la même raison pour un email inconnu et un mauvais mot de passe", async () => {
    const a = await authenticate("inconnu@exemple.test", PASSWORD, "ip2");
    const b = await authenticate("dirigeant@exemple.test", "mauvais mot de passe 1", "ip2");
    expect(a).toEqual({ ok: false, reason: "invalid" });
    expect(b).toEqual({ ok: false, reason: "invalid" });
  });

  it("verrouille après 5 échecs, même avec le bon mot de passe ensuite", async () => {
    for (let i = 0; i < 5; i++)
      await authenticate("dirigeant@exemple.test", "faux faux faux 1", `ip-l${i}`);
    expect(await authenticate("dirigeant@exemple.test", PASSWORD, "ip-ok")).toEqual({
      ok: false,
      reason: "locked",
    });
  });

  it("exige l'enrôlement TOTP pour un consultant", async () => {
    const r = await authenticate("consultant@exemple.test", PASSWORD, "ip3");
    expect(r.ok && r.mfa).toBe("enroll");
  });

  it("limite le débit par IP", async () => {
    let last;
    for (let i = 0; i < 11; i++) last = await authenticate(`x${i}@exemple.test`, "x", "ip-flood");
    expect(last).toEqual({ ok: false, reason: "rate_limited" });
  });
});
