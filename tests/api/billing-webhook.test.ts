import { beforeEach, describe, expect, it } from "vitest";
import Stripe from "stripe";
import { POST } from "@/app/api/stripe/webhook/route";
import { db } from "@/server/db";
import { makeOrg, makeUser, resetDb } from "../support/db";

const secret = process.env.STRIPE_WEBHOOK_SECRET!;
let n = 0;

function event(
  type: string,
  object: Record<string, unknown>,
  created = Math.floor(Date.now() / 1000),
) {
  n += 1;
  return {
    id: `evt_test_${Date.now()}_${n}`,
    object: "event",
    type,
    created,
    data: { object },
    livemode: false,
    api_version: "2025-01-01",
    pending_webhooks: 0,
    request: null,
  };
}

async function deliver(
  payload: object,
  opts: { sign?: boolean; timestamp?: number; tamper?: boolean } = {},
) {
  const body = JSON.stringify(payload);
  const header = Stripe.webhooks.generateTestHeaderString({
    payload: body,
    secret,
    timestamp: opts.timestamp,
  });
  const res = await POST(
    new Request("http://localhost/api/stripe/webhook", {
      method: "POST",
      body: opts.tamper ? body.replace("essentiel", "maitrise") : body,
      headers: opts.sign === false ? {} : { "stripe-signature": header },
    }),
  );
  return { status: res.status, json: res.status === 200 ? await res.json() : null };
}

async function referredOrg() {
  const user = await makeUser();
  const prescriber = await db.prescriber.create({
    data: {
      userId: user.id,
      firmName: "Cabinet Fictif",
      kind: "expert-comptable",
      code: `CODE${Date.now()}`,
      commissionRate: 0.1,
    },
  });
  const referral = await db.referral.create({
    data: { prescriberId: prescriber.id, status: "SIGNED_UP" },
  });
  const org = await makeOrg("Client");
  await db.organization.update({ where: { id: org.id }, data: { referralId: referral.id } });
  return { org, referral, prescriber };
}

const checkout = (orgId: string) =>
  event("checkout.session.completed", {
    id: "cs_test_1",
    object: "checkout.session",
    mode: "subscription",
    customer: `cus_test_${orgId}`,
    subscription: `sub_test_${orgId}`,
    metadata: { organizationId: orgId, planKey: "essentiel", interval: "month" },
  });

describe("webhooks Stripe", () => {
  beforeEach(resetDb);

  it("refuse une signature absente, fausse, un corps modifié ou un horodatage trop ancien", async () => {
    const { org } = await referredOrg();
    const payload = checkout(org.id);
    expect((await deliver(payload, { sign: false })).status).toBe(400);
    expect((await deliver(payload, { tamper: true })).status).toBe(400);
    expect(
      (await deliver(payload, { timestamp: Math.floor(Date.now() / 1000) - 3600 })).status,
    ).toBe(400);
    expect(await db.subscription.count()).toBe(0);
  });

  it("souscription : abonnement actif, parrainage converti ; un second envoi ne refait rien", async () => {
    const { org, referral } = await referredOrg();
    const payload = checkout(org.id);
    expect((await deliver(payload)).json).toEqual({ received: true, outcome: "processed" });
    expect((await deliver(payload)).json).toEqual({ received: true, outcome: "duplicate" });
    const sub = await db.subscription.findUniqueOrThrow({ where: { organizationId: org.id } });
    expect(sub).toMatchObject({
      status: "ACTIVE",
      planKey: "essentiel",
      stripeCustomerId: `cus_test_${org.id}`,
    });
    expect((await db.referral.findUniqueOrThrow({ where: { id: referral.id } })).status).toBe(
      "CONVERTED",
    );
  });

  it("impayé puis paiement : passage en retard, puis facture enregistrée, réactivation et commission", async () => {
    const { org, prescriber } = await referredOrg();
    await deliver(checkout(org.id));
    await deliver(
      event("invoice.payment_failed", {
        id: "in_test_1",
        object: "invoice",
        customer: `cus_test_${org.id}`,
        metadata: {},
      }),
    );
    const late = await db.subscription.findUniqueOrThrow({ where: { organizationId: org.id } });
    expect(late.status).toBe("PAST_DUE");
    expect(late.pastDueSince).not.toBeNull();
    await db.organization.update({
      where: { id: org.id },
      data: { status: "SUSPENDED", readOnlySince: new Date() },
    });

    const paid = {
      id: "in_test_2",
      object: "invoice",
      customer: `cus_test_${org.id}`,
      metadata: {},
      number: "KAIRN-0001",
      amount_paid: 36_000,
      total_excluding_tax: 30_000,
      subtotal_excluding_tax: 30_000,
      currency: "eur",
      hosted_invoice_url: "https://invoice.stripe.com/i/test",
      invoice_pdf: null,
      created: Math.floor(Date.now() / 1000),
    };
    await deliver(event("invoice.paid", paid));
    await deliver(
      event("invoice.paid", {
        ...paid,
        id: "in_test_3",
        total_excluding_tax: 150_000,
        subtotal_excluding_tax: 150_000,
        amount_paid: 180_000,
      }),
    );
    expect(
      (await db.subscription.findUniqueOrThrow({ where: { organizationId: org.id } })).status,
    ).toBe("ACTIVE");
    expect((await db.organization.findUniqueOrThrow({ where: { id: org.id } })).status).toBe(
      "ACTIVE",
    );
    expect(await db.invoice.count({ where: { organizationId: org.id } })).toBe(2);
    const commissions = await db.commission.findMany({ where: { prescriberId: prescriber.id } });
    expect(commissions).toHaveLength(1);
    expect(commissions[0]).toMatchObject({ baseCents: 180_000, amountCents: 18_000 });
  });

  it("résiliation : abonnement annulé, parrainage perdu ; client inconnu ignoré", async () => {
    const { org, referral } = await referredOrg();
    await deliver(checkout(org.id));
    await db.referral.update({ where: { id: referral.id }, data: { status: "CONVERTED" } });
    const sub = {
      id: `sub_test_${org.id}`,
      object: "subscription",
      status: "canceled",
      customer: `cus_test_${org.id}`,
      metadata: {},
      items: { data: [{ current_period_end: 1_900_000_000 }] },
    };
    await deliver(event("customer.subscription.deleted", sub));
    expect(
      (await db.subscription.findUniqueOrThrow({ where: { organizationId: org.id } })).status,
    ).toBe("CANCELED");
    expect((await db.referral.findUniqueOrThrow({ where: { id: referral.id } })).status).toBe(
      "CHURNED",
    );
    expect(
      (
        await deliver(
          event("invoice.paid", {
            id: "in_x",
            object: "invoice",
            customer: "cus_inconnu",
            metadata: {},
          }),
        )
      ).json?.outcome,
    ).toBe("ignored");
  });
});
