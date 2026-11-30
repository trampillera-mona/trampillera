import test from "node:test";
import assert from "node:assert/strict";
import { MemoryPaymentRepository, PaymentCore } from "./payment-core.js";

function makeCore() {
  let tick = Date.parse("2026-11-30T12:00:00.000Z");
  let sequence = 0;
  const repository = new MemoryPaymentRepository();
  const core = new PaymentCore({
    repository,
    now: () => new Date(tick),
    id: () => "order-" + (++sequence)
  });
  return { core, repository, advance: (ms) => { tick += ms; } };
}

test("creates a server-owned BTC order with bounded amount and expiry", async () => {
  const { core } = makeCore();
  const order = await core.createOrder({ productKey: "mars-world-pack", amountSats: 1200 });
  assert.equal(order.state, "CREATED");
  assert.equal(order.asset, "BTC");
  assert.equal(order.amountSats, 1200);
  assert.equal(new Date(order.expiresAt) - new Date(order.createdAt), 900000);
  await assert.rejects(core.createOrder({ productKey: "x", amountSats: 0 }), /INVALID_AMOUNT_SATS/);
});

test("invoice lifecycle must progress through pending before awaiting payment", async () => {
  const { core } = makeCore();
  const order = await core.createOrder({ productKey: "mars-world-pack", amountSats: 1200 });
  await assert.rejects(core.markAwaitingPayment(order.id, "invoice-1"), /INVALID_PAYMENT_TRANSITION/);
  await core.markInvoicePending(order.id);
  const result = await core.markAwaitingPayment(order.id, "invoice-1");
  assert.equal(result.order.state, "AWAITING_PAYMENT");
  assert.equal(result.order.invoiceId, "invoice-1");
});

test("browser-like claims and simulation cannot mark a real payment paid", async () => {
  const { core } = makeCore();
  const order = await core.createOrder({ productKey: "origami-maps", amountSats: 500 });
  await assert.rejects(
    core.recordVerifiedSettlement({ orderId: order.id, providerEventId: "evt-1", amountSats: 500, verified: true }),
    /INVALID_PAYMENT_TRANSITION/
  );
  const simulated = await core.simulate(order.id);
  assert.equal(simulated.order.state, "SIMULATED");
  await assert.rejects(
    core.recordVerifiedSettlement({ orderId: order.id, providerEventId: "evt-2", amountSats: 500, verified: true }),
    /INVALID_PAYMENT_TRANSITION/
  );
});

test("only exact server-verified settlement amount and asset can mark paid", async () => {
  const { core } = makeCore();
  const order = await core.createOrder({ productKey: "mars-world-pack", amountSats: 1000 });
  await core.markInvoicePending(order.id);
  await core.markAwaitingPayment(order.id, "ln-invoice-1");
  await assert.rejects(
    core.recordVerifiedSettlement({ orderId: order.id, providerEventId: "evt-wrong", amountSats: 999, verified: true }),
    /SETTLEMENT_AMOUNT_MISMATCH/
  );
  await assert.rejects(
    core.recordVerifiedSettlement({ orderId: order.id, providerEventId: "evt-asset", amountSats: 1000, asset: "USD", verified: true }),
    /SETTLEMENT_ASSET_MISMATCH/
  );
  const paid = await core.recordVerifiedSettlement({
    orderId: order.id, providerEventId: "openreceive-event-1",
    amountSats: 1000, asset: "BTC", verified: true, settledAt: "2026-11-30T12:02:00.000Z"
  });
  assert.equal(paid.order.state, "PAID");
  assert.equal(paid.order.paidAt, "2026-11-30T12:02:00.000Z");
});

test("duplicate provider event is idempotent", async () => {
  const { core, repository } = makeCore();
  const order = await core.createOrder({ productKey: "mars-world-pack", amountSats: 1000 });
  await core.markInvoicePending(order.id);
  await core.markAwaitingPayment(order.id, "ln-invoice-2");
  const evidence = {
    orderId: order.id, providerEventId: "provider-event-unique",
    amountSats: 1000, asset: "BTC", verified: true
  };
  const first = await core.recordVerifiedSettlement(evidence);
  const second = await core.recordVerifiedSettlement(evidence);
  assert.equal(first.order.state, "PAID");
  assert.equal(second.duplicate, true);
  assert.equal((await repository.listEvents(order.id)).filter((event) => event.type === "PROVIDER_SETTLEMENT_VERIFIED").length, 1);
  const publicEvents = await core.getEvents(order.id);
  assert.equal(publicEvents.some((event) => "providerEventId" in event), false);
});

test("unknown provider outcome can later be reconciled as paid", async () => {
  const { core } = makeCore();
  const order = await core.createOrder({ productKey: "polar-settlement", amountSats: 700 });
  await core.markInvoicePending(order.id);
  await core.markAwaitingPayment(order.id, "ln-invoice-3");
  await core.markUnknown(order.id, "provider timeout");
  const result = await core.recordVerifiedSettlement({
    orderId: order.id, providerEventId: "reconciled-event",
    amountSats: 700, asset: "BTC", verified: true
  });
  assert.equal(result.order.state, "PAID");
});

test("expired orders cannot be simulated or marked awaiting payment", async () => {
  const { core, advance } = makeCore();
  const order = await core.createOrder({ productKey: "moon-bay", amountSats: 100 });
  advance(901000);
  await assert.rejects(core.simulate(order.id), /ORDER_EXPIRED/);
  await assert.rejects(core.markInvoicePending(order.id), /ORDER_EXPIRED/);
});

test("event journal preserves state transition history", async () => {
  const { core } = makeCore();
  const order = await core.createOrder({ productKey: "origami-maps", amountSats: 300 });
  await core.markInvoicePending(order.id);
  await core.markAwaitingPayment(order.id, "ln-invoice-4");
  const events = await core.getEvents(order.id);
  assert.deepEqual(events.map((event) => event.type), [
    "INVOICE_CREATED", "INVOICE_REQUESTED", "ORDER_CREATED"
  ]);
});

test("settlement evidence must be explicitly verified by the server-side provider adapter", async () => {
  const { core } = makeCore();
  const order = await core.createOrder({ productKey: "mars-world-pack", amountSats: 1000 });
  await core.markInvoicePending(order.id);
  await core.markAwaitingPayment(order.id, "ln-invoice-unverified");
  await assert.rejects(
    core.recordVerifiedSettlement({ orderId: order.id, providerEventId: "forged-event", amountSats: 1000 }),
    /UNVERIFIED_SETTLEMENT/
  );
});
