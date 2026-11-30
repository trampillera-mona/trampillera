import test from "node:test";
import assert from "node:assert/strict";
import { CommerceLab } from "./engine.js";

function createReadyOrder(lab) {
  const order = lab.createOrder();
  lab.initialize(order.id);
  lab.selectMethod(order.id);
  lab.submit(order.id);
  return order.id;
}

test("creates synthetic order and records checkout lifecycle", () => {
  const lab = new CommerceLab();
  const order = lab.createOrder();
  assert.equal(order.status, "CREATED");
  lab.initialize(order.id);
  lab.selectMethod(order.id, "MOCK_CARD");
  lab.submit(order.id);
  const state = lab.snapshot();
  assert.deepEqual(state.events.map((event) => event.type), [
    "PAYMENT_SUBMITTED", "PAYMENT_METHOD_SELECTED", "CHECKOUT_INITIALIZED", "ORDER_CREATED"
  ]);
});

test("approved, declined and pending are separate simulated outcomes", () => {
  for (const [scenario, expected] of [["approved", "COMPLETED"], ["declined", "FAILED"], ["pending", "PENDING"]]) {
    const lab = new CommerceLab();
    const id = createReadyOrder(lab);
    assert.equal(lab.runScenario(id, scenario).status, expected);
    assert.equal(lab.snapshot().events[0].details.simulated, true);
  }
});

test("pending transaction can later resolve to approved or declined", () => {
  const lab = new CommerceLab();
  const id = createReadyOrder(lab);
  assert.equal(lab.runScenario(id, "pending").status, "PENDING");
  assert.equal(lab.runScenario(id, "approved").status, "COMPLETED");
});

test("pending transaction can resolve as declined and terminal states cannot repeat", () => {
  const lab = new CommerceLab();
  const id = createReadyOrder(lab);
  lab.runScenario(id, "pending");
  assert.equal(lab.runScenario(id, "declined").status, "FAILED");
  assert.throws(() => lab.runScenario(id, "approved"), /PAYMENT_NOT_SUBMITTED/);
});

test("unknown scenarios are rejected", () => {
  const lab = new CommerceLab();
  const id = createReadyOrder(lab);
  assert.throws(() => lab.runScenario(id, "charge-real-card"), /UNKNOWN_SCENARIO/);
});

test("cancel and refund follow lifecycle constraints", () => {
  const lab = new CommerceLab();
  const cancelled = lab.createOrder();
  lab.initialize(cancelled.id);
  assert.equal(lab.runScenario(cancelled.id, "cancel").status, "CANCELLED");
  const paidId = createReadyOrder(lab);
  lab.runScenario(paidId, "approved");
  assert.equal(lab.runScenario(paidId, "refund").status, "REFUNDED");
});

test("refund cannot be requested before simulated completion", () => {
  const lab = new CommerceLab();
  const id = createReadyOrder(lab);
  assert.throws(() => lab.runScenario(id, "refund"), /REFUND_REQUIRES_COMPLETED_ORDER/);
});

test("ledger reset removes only synthetic lab state", () => {
  const lab = new CommerceLab();
  lab.createOrder();
  assert.deepEqual(lab.reset(), { removed: 1 });
  assert.equal(lab.snapshot().orders.length, 0);
  assert.equal(lab.snapshot().events.length, 0);
});
