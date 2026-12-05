import { beforeEach, describe, expect, it } from "vitest";
import { runDunning } from "@/features/billing/dunning-job";
import { db } from "@/server/db";
import { makeCtx, resetDb } from "../support/db";

const day = 86_400_000;

describe("relances et suspension douce", () => {
  beforeEach(resetDb);

  it("une relance par étape, même si le job tourne deux fois ; suspension à J+14 sans perte de données", async () => {
    const ctx = await makeCtx();
    const since = new Date("2026-11-01T09:00:00Z");
    await db.subscription.create({
      data: {
        organizationId: ctx.org.id,
        planKey: "essentiel",
        interval: "month",
        status: "PAST_DUE",
        pastDueSince: since,
        stripeCustomerId: "cus_late",
      },
    });
    await db.action.create({
      data: {
        organizationId: ctx.org.id,
        title: "Action témoin",
        description: "Témoin de conservation des données",
        domain: "cyber",
        criticality: 2,
        effort: 1,
        gain: 1,
        priority: 1,
      },
    });

    expect(await runDunning(new Date(since.getTime() + 1000))).toEqual({
      reminders: 1,
      suspended: 0,
    });
    expect(await runDunning(new Date(since.getTime() + 2000))).toEqual({
      reminders: 0,
      suspended: 0,
    });
    expect(await runDunning(new Date(since.getTime() + 7 * day))).toEqual({
      reminders: 1,
      suspended: 0,
    });
    expect(
      (await db.subscription.findFirstOrThrow({ where: { organizationId: ctx.org.id } }))
        .dunningStep,
    ).toBe(3);

    expect(await runDunning(new Date(since.getTime() + 14 * day))).toEqual({
      reminders: 0,
      suspended: 1,
    });
    expect(await runDunning(new Date(since.getTime() + 15 * day))).toEqual({
      reminders: 0,
      suspended: 0,
    });
    const org = await db.organization.findUniqueOrThrow({ where: { id: ctx.org.id } });
    expect(org.status).toBe("SUSPENDED");
    expect(org.readOnlySince).not.toBeNull();
    expect(await db.action.count({ where: { organizationId: ctx.org.id } })).toBe(1);
    expect(
      await db.notification.count({ where: { organizationId: ctx.org.id, kind: "billing" } }),
    ).toBe(1);
  });
});
