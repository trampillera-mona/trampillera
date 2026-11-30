import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import pg from "pg";
import { PaymentCore, PostgresPaymentRepository } from "./payment-core.js";

test("PostgreSQL repository persists orders and idempotent settlement events", async (t) => {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) return t.skip("DATABASE_URL is not configured");
  const { Pool } = pg;
  const pool = new Pool({ connectionString, max: 2 });
  const schema = "pay_lab_ci_" + randomUUID().replaceAll("-", "").slice(0, 16);
  try {
    await pool.query(`CREATE SCHEMA ${schema}`);
    const repository = new PostgresPaymentRepository(pool, schema);
    await repository.ensureSchema();
    const core = new PaymentCore({ repository });
    const order = await core.createOrder({ productKey: "ci-payment-core", amountSats: 1234 });
    assert.equal((await core.getOrder(order.id)).state, "CREATED");
    await core.markInvoicePending(order.id);
    await core.markAwaitingPayment(order.id, "ci-ln-invoice");
    const evidence = {
      orderId: order.id,
      providerEventId: "ci-provider-event-" + randomUUID(),
      amountSats: 1234,
      asset: "BTC",
      verified: true
    };
    const first = await core.recordVerifiedSettlement(evidence);
    const replay = await core.recordVerifiedSettlement(evidence);
    assert.equal(first.order.state, "PAID");
    assert.equal(replay.duplicate, true);
    assert.equal((await core.getOrder(order.id)).state, "PAID");
    const events = await core.getEvents(order.id);
    assert.deepEqual(events.map((event) => event.type), [
      "PROVIDER_SETTLEMENT_VERIFIED", "INVOICE_CREATED", "INVOICE_REQUESTED", "ORDER_CREATED"
    ]);
    await assert.rejects(
      core.recordVerifiedSettlement({
        ...evidence,
        orderId: order.id,
        providerEventId: "ci-wrong-amount-" + randomUUID(),
        amountSats: 1233
      }),
      /SETTLEMENT_AMOUNT_MISMATCH/
    );
  } finally {
    await pool.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`).catch(() => {});
    await pool.end();
  }
});
