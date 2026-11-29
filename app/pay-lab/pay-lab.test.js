import test from "node:test";
import assert from "node:assert/strict";
import { nextOrderStatus, isTerminalOrderStatus } from "./status.js";

test("simulation can never be represented as a real paid order", () => {
  assert.equal(nextOrderStatus("AWAITING_PAYMENT", "simulation"), "SIMULATED");
  assert.notEqual(nextOrderStatus("AWAITING_PAYMENT", "simulation"), "PAID");
  assert.equal(isTerminalOrderStatus("SIMULATED"), true);
});

test("only wallet settlement evidence can mark an order paid", () => {
  assert.equal(nextOrderStatus("AWAITING_PAYMENT", "wallet-settled"), "PAID");
  assert.throws(() => nextOrderStatus("AWAITING_PAYMENT", "browser-claim"), /UNSUPPORTED_SETTLEMENT_EVIDENCE/);
});

test("terminal orders cannot be settled or simulated twice", () => {
  assert.throws(() => nextOrderStatus("SIMULATED", "wallet-settled"), /ORDER_ALREADY_TERMINAL/);
  assert.throws(() => nextOrderStatus("PAID", "simulation"), /ORDER_ALREADY_TERMINAL/);
});
