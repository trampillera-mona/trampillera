import test from "node:test";
import assert from "node:assert/strict";
import { normalizeBaseUrl } from "../app/payment-providers/http.js";
import { testBTCPayConnection } from "../app/payment-providers/adapters/btcpay.js";
import { testLNbitsConnection } from "../app/payment-providers/adapters/lnbits.js";
import { testOpenNodeConnection } from "../app/payment-providers/adapters/opennode.js";
import { listPaymentProviders, testPaymentProvider } from "../app/payment-providers/registry.js";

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
