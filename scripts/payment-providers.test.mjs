import test from "node:test";
import assert from "node:assert/strict";
import { normalizeBaseUrl } from "../app/payment-providers/http.js";
import { testBTCPayConnection, lookupBTCPayInvoice } from "../app/payment-providers/adapters/btcpay.js";
import { testLNbitsConnection, lookupLNbitsPayment } from "../app/payment-providers/adapters/lnbits.js";
import { testOpenNodeConnection, lookupOpenNodeCharge } from "../app/payment-providers/adapters/opennode.js";
import { listPaymentProviders, testPaymentProvider, lookupPaymentProviderTransaction } from "../app/payment-providers/registry.js";

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

test("provider base URLs require HTTPS outside explicit local adapter tests", () => {
  assert.throws(() => normalizeBaseUrl("http://example.com"), { code: "HTTPS_REQUIRED" });
  assert.equal(normalizeBaseUrl("http://127.0.0.1:3000", { allowLocalHttp: true }).hostname, "127.0.0.1");
  assert.throws(() => normalizeBaseUrl("https://user:pass@example.com"), { code: "INVALID_BASE_URL" });
});

test("BTCPay adapter performs only health, server-info and store GET requests", async () => {
  const calls = [];
  const queue = [
    jsonResponse({ synchronized: true }),
    jsonResponse({ version: "2.0.0", supportedPaymentMethods: ["BTC"] }),
    jsonResponse({ id: "store-123", name: "Test Store" })
  ];
  const result = await testBTCPayConnection({
    serverUrl: "https://btcpay.example",
    apiKey: "test-key",
    storeId: "store-123"
  }, { fetchImpl: async (url, init) => { calls.push({ url: String(url), method: init.method, headers: init.headers }); return queue.shift(); } });
  assert.equal(result.ok, true);
  assert.equal(result.metadata.storeVerified, true);
  assert.equal(calls.length, 3);
  assert.ok(calls.every((call) => call.method === "GET"));
  assert.equal(calls[1].headers.Authorization, "token test-key");
  assert.match(calls[2].url, /api\/v1\/stores\/store-123$/);
});

test("LNbits adapter uses the wallet Invoice Key header and does not create payments", async () => {
  let call;
  const result = await testLNbitsConnection({
    baseUrl: "https://lnbits.example",
    invoiceKey: "invoice-read-key"
  }, { fetchImpl: async (url, init) => { call = { url: String(url), method: init.method, headers: init.headers }; return jsonResponse({ id: "wallet-1", name: "Test Wallet", balance: 0 }); } });
  assert.equal(result.ok, true);
  assert.equal(call.method, "GET");
  assert.equal(call.headers["X-Api-Key"], "invoice-read-key");
  assert.match(call.url, /api\/v1\/wallet$/);
});

test("OpenNode adapter is restricted to the Development API in the test phase", async () => {
  let call;
  const result = await testOpenNodeConnection({
    apiKey: "development-key",
    environment: "development"
  }, { fetchImpl: async (url, init) => { call = { url: String(url), method: init.method, headers: init.headers }; return jsonResponse({ data: { balance: {} } }); } });
  assert.equal(result.ok, true);
  assert.equal(call.url, "https://dev-api.opennode.com/v1/account/balance");
  assert.equal(call.method, "GET");
  assert.equal(call.headers.Authorization, "development-key");
  await assert.rejects(() => testOpenNodeConnection({
    apiKey: "production-key",
    environment: "production"
  }, { fetchImpl: async () => { throw new Error("must not call production"); } }), { code: "PRODUCTION_DISABLED_IN_TEST_PHASE" });
});

test("unconfigured providers never make outbound requests and never report connected", async () => {
  let called = false;
  const env = {};
  const result = await testPaymentProvider("btcpay", { env, fetchImpl: async () => { called = true; } });
  assert.equal(result.errorCode, "NOT_CONFIGURED");
  assert.equal(called, false);
  const rows = listPaymentProviders({ env });
  assert.ok(rows.every((row) => row.status === "NOT_CONFIGURED"));
});


test("BTCPay invoice lookup is a scoped GET and maps only settled invoices with exact order metadata", async () => {
  let call;
  const result = await lookupBTCPayInvoice({
    serverUrl: "https://btcpay.example",
    apiKey: "read-key",
    storeId: "store-123"
  }, "invoice-123", {
    fetchImpl: async (url, init) => {
      call = { url: String(url), method: init.method, headers: init.headers };
      return jsonResponse({
        id: "invoice-123",
        status: "Settled",
        additionalStatus: "None",
        amount: "20.00",
        currency: "EUR",
        metadata: { orderId: "order-123" },
        createdTime: 1796030400
      });
    }
  });
  assert.equal(call.method, "GET");
  assert.match(call.url, /api\/v1\/invoices\/invoice-123$/);
  assert.equal(call.headers.Authorization, "token read-key");
  assert.equal(result.transaction.amountMinor, 2000);
  assert.equal(result.transaction.merchantOrderId, "order-123");
  assert.equal(result.transaction.settlementStatus, "SETTLED");
  assert.equal(result.transaction.currency, "EUR");
});

test("BTCPay partial, overpaid, late and manually marked invoice exceptions never normalize as settled", async () => {
  for (const additionalStatus of ["PaidPartial", "PaidOver", "PaidLate", "Marked", "Invalid"]) {
    const result = await lookupBTCPayInvoice({
      serverUrl: "https://btcpay.example", apiKey: "read-key", storeId: "store-123"
    }, "invoice-123", {
      fetchImpl: async () => jsonResponse({
        id: "invoice-123", status: "Settled", additionalStatus,
        amount: "20.00", currency: "EUR", metadata: { orderId: "order-123" }
      })
    });
    assert.equal(result.transaction.settlementStatus, "UNKNOWN");
  }
});

test("BTCPay BTC decimal amount is converted exactly to satoshis", async () => {
  const result = await lookupBTCPayInvoice({
    serverUrl: "https://btcpay.example", apiKey: "read-key", storeId: "store-123"
  }, "invoice-btc", {
    fetchImpl: async () => jsonResponse({
      id: "invoice-btc", status: "Settled", additionalStatus: "None",
      amount: "0.00001234", currency: "BTC", metadata: { orderId: "btc-order" }
    })
  });
  assert.equal(result.transaction.amountMinor, 1234);
  assert.equal(result.transaction.currency, "BTC");
});

test("LNbits status lookup uses Invoice Key GET and returns satoshi evidence without inventing order reference", async () => {
  let call;
  const result = await lookupLNbitsPayment({
    baseUrl: "https://lnbits.example", invoiceKey: "invoice-read-key"
  }, "checking-123", {
    fetchImpl: async (url, init) => {
      call = { url: String(url), method: init.method, headers: init.headers };
      return jsonResponse({
        paid: true,
        details: { checking_id: "checking-123", amount: 2500, fee: 1, status: "success", time: 1796030400 }
      });
    }
  });
  assert.equal(call.method, "GET");
  assert.match(call.url, /api\/v1\/payments\/checking-123$/);
  assert.equal(call.headers["X-Api-Key"], "invoice-read-key");
  assert.equal(result.transaction.amountMinor, 2500);
  assert.equal(result.transaction.currency, "BTC");
  assert.equal(result.transaction.merchantOrderId, null);
  assert.equal(result.transaction.settlementStatus, "SETTLED");
});

test("LNbits inconsistent paid flag and payment status fail closed", async () => {
  const result = await lookupLNbitsPayment({
    baseUrl: "https://lnbits.example", invoiceKey: "invoice-read-key"
  }, "checking-123", {
    fetchImpl: async () => jsonResponse({
      paid: false,
      details: { checking_id: "checking-123", amount: 2500, status: "success", time: 1796030400 }
    })
  });
  assert.equal(result.transaction.settlementStatus, "PENDING");
});

test("OpenNode charge lookup is Development-only GET and does not claim unverified response fields", async () => {
  let call;
  const result = await lookupOpenNodeCharge({
    apiKey: "development-key", environment: "development"
  }, "charge-123", {
    fetchImpl: async (url, init) => {
      call = { url: String(url), method: init.method, headers: init.headers };
      return jsonResponse({ data: { id: "charge-123", status: "paid" } });
    }
  });
  assert.equal(call.url, "https://dev-api.opennode.com/v2/charge/charge-123");
  assert.equal(call.method, "GET");
  assert.equal(call.headers.Authorization, "development-key");
  assert.equal(result.lookupStatus, "READ_SUCCEEDED_MAPPING_BLOCKED");
  assert.equal(result.transaction, null);
  await assert.rejects(() => lookupOpenNodeCharge({
    apiKey: "production-key", environment: "production"
  }, "charge-123", { fetchImpl: async () => { throw new Error("must not call production"); } }), { code: "PRODUCTION_DISABLED_IN_TEST_PHASE" });
});

test("provider registry refuses lookup without a stored provider reference and makes no request", async () => {
  let called = false;
  const result = await lookupPaymentProviderTransaction("btcpay", "", {
    env: {
      BTCPAY_SERVER_URL: "https://btcpay.example",
      BTCPAY_API_KEY: "read-key",
      BTCPAY_STORE_ID: "store-123"
    },
    fetchImpl: async () => { called = true; }
  });
  assert.equal(result.errorCode, "PROVIDER_REFERENCE_MISSING");
  assert.equal(result.requestMade, false);
  assert.equal(called, false);
});
