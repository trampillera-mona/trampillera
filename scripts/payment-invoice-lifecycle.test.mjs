import test from "node:test";
import assert from "node:assert/strict";
import { createBTCPayInvoice } from "../app/payment-providers/adapters/btcpay.js";
import { createProviderInvoice } from "../app/payment-core/invoice-lifecycle.js";

function response(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

function fakePool() {
  const state = {
    intent: {
      id: "pay-123",
      merchant_order_id: "order-123",
      provider_id: "btcpay",
      amount_minor: "2500",
      currency: "EUR",
      status: "CREATED",
      provider_reference: ""
    },
    attempt: null,
    events: []
  };
  function query(sql, params = []) {
    if (sql.includes("UPDATE payment_provider_invoice_attempts SET status=$2")) {
      state.attempt.status = params[1];
      state.attempt.error_code = params[2];
      return { rowCount: 1, rows: [] };
    }
    if (sql.includes("INSERT INTO payment_events")) {
      state.events.push({ sql, params });
      return { rowCount: 1, rows: [] };
    }
    throw new Error("Unexpected pool query: " + sql);
  }
  return {
    state,
    query,
    async connect() {
      return {
        async query(sql, params = []) {
          if (sql === "BEGIN" || sql === "COMMIT" || sql === "ROLLBACK") return { rowCount: 0, rows: [] };
          if (sql.includes("FROM payment_intents WHERE id=$1 FOR UPDATE")) {
            return { rowCount: 1, rows: [{ ...state.intent }] };
          }
          if (sql.includes("FROM payment_provider_invoice_attempts WHERE payment_id=$1")) {
            return state.attempt ? { rowCount: 1, rows: [{ ...state.attempt }] } : { rowCount: 0, rows: [] };
          }
          if (sql.startsWith("INSERT INTO payment_provider_invoice_attempts")) {
            state.attempt = {
              id: params[0], payment_id: params[1], provider_id: params[2],
              status: "CREATING", request_fingerprint: params[3],
              provider_reference: "", checkout_url: "", error_code: ""
            };
            return { rowCount: 1, rows: [] };
          }
          if (sql.startsWith("UPDATE payment_provider_invoice_attempts SET status='CREATED'")) {
            state.attempt.status = "CREATED";
            state.attempt.provider_reference = params[1];
            state.attempt.checkout_url = params[2];
            return { rowCount: 1, rows: [] };
          }
          if (sql.startsWith("UPDATE payment_intents SET provider_reference")) {
            state.intent.provider_reference = params[1];
            state.intent.status = "PENDING";
            return { rowCount: 1, rows: [] };
          }
          if (sql.startsWith("INSERT INTO payment_events")) {
            state.events.push({ sql, params });
            return { rowCount: 1, rows: [] };
          }
          throw new Error("Unexpected client query: " + sql);
        },
        release() {}
      };
    }
  };
}

test("BTCPay invoice creation uses exact minor-unit conversion and a server-side POST", async () => {
  let call;
  const result = await createBTCPayInvoice({
    serverUrl: "https://btcpay.example", apiKey: "secret", storeId: "store-1"
  }, {
    id: "pay-123", merchant_order_id: "order-123", amount_minor: "2500", currency: "EUR"
  }, {
    fetchImpl: async (url, init) => {
      call = { url: String(url), init, body: JSON.parse(init.body) };
      return response({ id: "invoice-123", checkoutLink: "https://btcpay.example/i/invoice-123" });
    }
  });
  assert.equal(call.init.method, "POST");
  assert.match(call.url, /api\/v1\/stores\/store-1\/invoices$/);
  assert.equal(call.init.headers.Authorization, "token secret");
  assert.equal(call.body.amount, "25.00");
  assert.equal(call.body.currency, "EUR");
  assert.equal(call.body.metadata.orderId, "order-123");
  assert.equal(call.body.metadata.paymentIntentId, "pay-123");
  assert.equal(result.invoiceId, "invoice-123");
});

test("BTCPay BTC amount is formatted as exact satoshis and checkout host is constrained", async () => {
  const result = await createBTCPayInvoice({
    serverUrl: "https://btcpay.example", apiKey: "secret", storeId: "store-1"
  }, {
    id: "pay-btc", merchant_order_id: "btc-order", amount_minor: "1234", currency: "BTC"
  }, {
    fetchImpl: async (_url, init) => {
      assert.equal(JSON.parse(init.body).amount, "0.00001234");
      return response({ id: "invoice-btc", checkoutLink: "https://btcpay.example/i/invoice-btc" });
    }
  });
  assert.equal(result.amount, "0.00001234");
  await assert.rejects(() => createBTCPayInvoice({
    serverUrl: "https://btcpay.example", apiKey: "secret", storeId: "store-1"
  }, {
    id: "pay-btc", merchant_order_id: "btc-order", amount_minor: "1234", currency: "BTC"
  }, {
    fetchImpl: async () => response({ id: "invoice-btc", checkoutLink: "https://attacker.example/collect" })
  }), { code: "INVALID_CHECKOUT_URL" });
});

test("provider invoice lifecycle persists one BTCPay invoice and moves intent to PENDING", async () => {
  const pool = fakePool();
  let calls = 0;
  const env = {
    BTCPAY_SERVER_URL: "https://btcpay.example",
    BTCPAY_API_KEY: "secret",
    BTCPAY_STORE_ID: "store-1"
  };
  const options = {
    env,
    fetchImpl: async () => {
      calls++;
      return response({ id: "invoice-123", checkoutLink: "https://btcpay.example/i/invoice-123" });
    }
  };
  const first = await createProviderInvoice(pool, "pay-123", options);
  assert.equal(first.reused, false);
  assert.equal(first.item.status, "CREATED");
  assert.equal(pool.state.intent.status, "PENDING");
  assert.equal(pool.state.intent.provider_reference, "invoice-123");
  assert.equal(calls, 1);

  const second = await createProviderInvoice(pool, "pay-123", options);
  assert.equal(second.reused, true);
  assert.equal(second.item.provider_reference, "invoice-123");
  assert.equal(calls, 1);
});

test("ambiguous provider failure is persisted as UNKNOWN and cannot be retried", async () => {
  const pool = fakePool();
  let calls = 0;
  const options = {
    env: {
      BTCPAY_SERVER_URL: "https://btcpay.example",
      BTCPAY_API_KEY: "secret",
      BTCPAY_STORE_ID: "store-1"
    },
    fetchImpl: async () => { calls++; throw new TypeError("network dropped"); }
  };
  await assert.rejects(() => createProviderInvoice(pool, "pay-123", options), { code: "PROVIDER_INVOICE_OUTCOME_UNKNOWN" });
  assert.equal(pool.state.attempt.status, "UNKNOWN");
  await assert.rejects(() => createProviderInvoice(pool, "pay-123", options), { code: "PROVIDER_INVOICE_OUTCOME_UNKNOWN" });
  assert.equal(calls, 1);
});

test("unconfigured provider is rejected before any outbound request", async () => {
  const pool = fakePool();
  let calls = 0;
  await assert.rejects(() => createProviderInvoice(pool, "pay-123", {
    env: {},
    fetchImpl: async () => { calls++; throw new Error("must not call"); }
  }), { code: "PROVIDER_INVOICE_CREATE_FAILED" });
  assert.equal(calls, 0);
  assert.equal(pool.state.attempt.status, "FAILED");
});
