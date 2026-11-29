import test from "node:test";
import assert from "node:assert/strict";
import { createOpenReceive } from "@openreceive/node";
import { createFakeWallet } from "./fake-wallet.js";

test("Pay Lab fake wallet passes receive-only preflight and creates an invoice", async () => {
  const wallet = createFakeWallet();
  const service = await createOpenReceive({ client: wallet.client });

  try {
    const checkout = await service.createCheckout({
      reference: "pay-lab-unit-test",
      amount: { sats: 250 },
      memo: "TRAMPILLERA PAY LAB test"
    });

    assert.equal(checkout.reference, "pay-lab-unit-test");
    assert.equal(checkout.amountMsats, 250000);
    assert.match(checkout.paymentHash, /^[a-f0-9]{64}$/);
    assert.match(checkout.bolt11, /^lnbcfake/);
    assert.equal(wallet.issued.has(checkout.paymentHash), true);
  } finally {
    await service.close();
  }
});

test("Pay Lab only reports a payment settled after wallet history confirms it", async () => {
  const wallet = createFakeWallet();
  const service = await createOpenReceive({ client: wallet.client });

  try {
    const checkout = await service.createCheckout({
      reference: "pay-lab-settlement-test",
      amount: { sats: 100 },
      memo: "TRAMPILLERA PAY LAB settlement test"
    });

    const attempt = {
      paymentHash: checkout.paymentHash,
      createdAt: checkout.createdAt
    };

    const pending = await service.reconcilePayments({ attempts: [attempt] });
    assert.equal(pending[0]?.status, "pending");

    wallet.settleInvoice(checkout.paymentHash);

    const settled = await service.reconcilePayments({ attempts: [attempt] });
    assert.equal(settled[0]?.status, "settled");
    assert.ok(Number.isInteger(settled[0]?.paidAt));
  } finally {
    await service.close();
  }
});
