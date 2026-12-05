import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { tenantDb, TenantViolationError } from "@/server/tenant";
import { makeOrg, makeUser, resetDb } from "../support/db";

describe("isolation multi-tenant (tenantDb)", () => {
  let orgA: { id: string };
  let orgB: { id: string };
  let actionB: { id: string };
  let userId: string;

  beforeEach(async () => {
    await resetDb();
    orgA = await makeOrg("A");
    orgB = await makeOrg("B");
    userId = (await makeUser()).id;
    actionB = await tenantDb(orgB.id).action.create({
      data: {
        organizationId: orgB.id,
        domain: "cyber",
        title: "Activer la MFA",
        description: "…",
        criticality: 3,
        effort: 1,
        gain: 5,
        priority: 15,
      },
    });
  });

  it("A ne lit pas les actions de B (findMany, findUnique, findFirst, count)", async () => {
    const a = tenantDb(orgA.id);
    expect(await a.action.findMany()).toHaveLength(0);
    expect(await a.action.findUnique({ where: { id: actionB.id } })).toBeNull();
    expect(await a.action.findFirst({ where: { id: actionB.id } })).toBeNull();
    expect(await a.action.count()).toBe(0);
  });

  it("A ne modifie ni ne supprime les actions de B", async () => {
    const a = tenantDb(orgA.id);
    await expect(
      a.action.update({ where: { id: actionB.id }, data: { title: "piraté" } }),
    ).rejects.toThrow();
    expect(
      (await a.action.updateMany({ where: { id: actionB.id }, data: { title: "piraté" } })).count,
    ).toBe(0);
    await expect(a.action.delete({ where: { id: actionB.id } })).rejects.toThrow();
    expect((await a.action.deleteMany({ where: { id: actionB.id } })).count).toBe(0);
    const intact = await db.action.findUniqueOrThrow({ where: { id: actionB.id } });
    expect(intact.title).toBe("Activer la MFA");
  });

  it("un filtre organizationId explicite vers B est écrasé", async () => {
    const a = tenantDb(orgA.id);
    expect(await a.action.findMany({ where: { organizationId: orgB.id } })).toHaveLength(0);
  });

  it("A ne peut pas créer de données dans B", async () => {
    const a = tenantDb(orgA.id);
    await expect(
      a.notification.create({
        data: { organizationId: orgB.id, kind: "x", title: "t", body: "b" },
      }),
    ).rejects.toBeInstanceOf(TenantViolationError);
  });

  it("A ne peut pas déplacer une donnée vers B", async () => {
    const a = tenantDb(orgA.id);
    const n = await a.notification.create({
      data: { organizationId: orgA.id, kind: "x", title: "t", body: "b" },
    });
    await expect(
      a.notification.update({ where: { id: n.id }, data: { organizationId: orgB.id } }),
    ).rejects.toBeInstanceOf(TenantViolationError);
  });

  it("les créations reçoivent l'organisation courante", async () => {
    const n = await tenantDb(orgA.id).notification.create({
      data: { organizationId: orgA.id, kind: "x", title: "t", body: "b" },
    });
    expect(n.organizationId).toBe(orgA.id);
  });

  it("les modèles plateforme sont refusés", async () => {
    await expect(tenantDb(orgA.id).user.findMany()).rejects.toBeInstanceOf(TenantViolationError);
    expect(userId).toBeTruthy();
  });

  it("refuse un organizationId vide", () => {
    expect(() => tenantDb("")).toThrow(TenantViolationError);
  });
});
