import { beforeEach, describe, expect, it } from "vitest";
import {
  eligiblePlans,
  openPortal,
  startCheckout,
  type BillingGateway,
} from "@/features/billing/service";
import { ForbiddenError } from "@/server/auth/guard";
import { db } from "@/server/db";
import { makeCtx, resetDb } from "../support/db";

function fakeGateway() {
  const calls: { method: string; input: Record<string, unknown> }[] = [];
  const gateway: BillingGateway = {
    async createCustomer(input) {
      calls.push({ method: "customer", input });
      return { id: `cus_fake_${calls.length}` };
    },
    async createCheckout(input) {
      calls.push({ method: "checkout", input });
      return { url: "https://checkout.stripe.test/session" };
    },
    async createPortal(input) {
      calls.push({ method: "portal", input });
      return { url: "https://billing.stripe.test/portal" };
    },
  };
  return { gateway, calls };
}

describe("souscription", () => {
  beforeEach(resetDb);

  it("offres éligibles : la tranche d'effectif et au-dessus", () => {
    expect(eligiblePlans(42).map((p) => p.key)).toEqual(["essentiel", "pilotage", "maitrise"]);
    expect(eligiblePlans(120).map((p) => p.key)).toEqual(["pilotage", "maitrise"]);
    expect(eligiblePlans(400).map((p) => p.key)).toEqual(["maitrise"]);
  });

  it("Checkout : montants du catalogue, installation incluse, client créé une seule fois", async () => {
    const ctx = await makeCtx();
    const { gateway, calls } = fakeGateway();
    const res = await startCheckout(
      ctx,
      gateway,
      { planKey: "pilotage", interval: "year" },
      "http://localhost:3000",
    );
    expect(res).toEqual({ ok: true, url: "https://checkout.stripe.test/session" });
    const checkout = calls.find((c) => c.method === "checkout")!.input;
    expect(checkout).toMatchObject({
      recurringCents: 550_000,
      setupCents: 220_000,
      currency: "eur",
      interval: "year",
      organizationId: ctx.org.id,
    });
    await startCheckout(
      ctx,
      gateway,
      { planKey: "essentiel", interval: "month" },
      "http://localhost:3000",
    );
    expect(calls.filter((c) => c.method === "customer")).toHaveLength(1);
    expect(
      (await db.subscription.findUniqueOrThrow({ where: { organizationId: ctx.org.id } })).status,
    ).toBe("INCOMPLETE");
  });

  it("refuse une offre sous la tranche d'effectif et un second abonnement actif", async () => {
    const ctx = await makeCtx();
    await db.organization.update({ where: { id: ctx.org.id }, data: { headcount: 120 } });
    ctx.org.headcount = 120;
    const { gateway } = fakeGateway();
    expect(
      await startCheckout(ctx, gateway, { planKey: "essentiel", interval: "month" }, ""),
    ).toMatchObject({ ok: false });
    await db.subscription.create({
      data: {
        organizationId: ctx.org.id,
        planKey: "pilotage",
        interval: "month",
        status: "ACTIVE",
        stripeCustomerId: "cus_x",
      },
    });
    expect(
      await startCheckout(ctx, gateway, { planKey: "pilotage", interval: "month" }, ""),
    ).toMatchObject({ ok: false });
  });

  it("reprise après résiliation : pas de seconds frais d'installation", async () => {
    const ctx = await makeCtx();
    await db.subscription.create({
      data: {
        organizationId: ctx.org.id,
        planKey: "essentiel",
        interval: "month",
        status: "CANCELED",
        stripeCustomerId: "cus_old",
        stripeSubscriptionId: "sub_old",
      },
    });
    const { gateway, calls } = fakeGateway();
    await startCheckout(ctx, gateway, { planKey: "essentiel", interval: "month" }, "");
    expect(calls.find((c) => c.method === "checkout")!.input).toMatchObject({
      customerId: "cus_old",
      setupCents: 0,
    });
    expect(calls.some((c) => c.method === "customer")).toBe(false);
  });

  it("droits : un contributeur ne souscrit pas ; une organisation suspendue peut régulariser", async () => {
    const { gateway } = fakeGateway();
    const contributor = await makeCtx("CLIENT_CONTRIBUTOR");
    await expect(
      startCheckout(contributor, gateway, { planKey: "essentiel", interval: "month" }, ""),
    ).rejects.toBeInstanceOf(ForbiddenError);
    const owner = await makeCtx();
    await db.subscription.create({
      data: {
        organizationId: owner.org.id,
        planKey: "essentiel",
        interval: "month",
        status: "PAST_DUE",
        stripeCustomerId: "cus_late",
      },
    });
    owner.org.status = "SUSPENDED";
    expect(await openPortal(owner, gateway, "")).toEqual({
      ok: true,
      url: "https://billing.stripe.test/portal",
    });
  });
});
