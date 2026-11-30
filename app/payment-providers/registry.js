import { testBTCPayConnection } from "./adapters/btcpay.js";
import { testLNbitsConnection } from "./adapters/lnbits.js";
import { testOpenNodeConnection, lookupOpenNodeCharge } from "./adapters/opennode.js";
import { lookupBTCPayInvoice } from "./adapters/btcpay.js";
import { lookupLNbitsPayment } from "./adapters/lnbits.js";
import { safeFailure } from "./http.js";

const PROVIDERS = Object.freeze([
  { id: "btcpay", name: "BTCPay Server", category: "SELF_HOSTED_BITCOIN", testMode: "READ_ONLY" },
  { id: "lnbits", name: "LNbits", category: "LIGHTNING_WALLET", testMode: "READ_ONLY" },
  { id: "opennode", name: "OpenNode", category: "HOSTED_BITCOIN", testMode: "DEVELOPMENT_READ_ONLY" }
]);

function readConfig(env) {
  return {
    btcpay: {
      serverUrl: env.BTCPAY_SERVER_URL || "",
      apiKey: env.BTCPAY_API_KEY || "",
      storeId: env.BTCPAY_STORE_ID || ""
    },
    lnbits: {
      baseUrl: env.LNBITS_BASE_URL || "",
      invoiceKey: env.LNBITS_INVOICE_KEY || ""
    },
    opennode: {
      apiKey: env.OPENNODE_DEVELOPMENT_API_KEY || "",
      environment: env.OPENNODE_ENVIRONMENT || "development"
    }
  };
}

function configured(id, config) {
  if (id === "btcpay") return Boolean(config.serverUrl && config.apiKey && config.storeId);
  if (id === "lnbits") return Boolean(config.baseUrl && config.invoiceKey);
  if (id === "opennode") return Boolean(config.apiKey && config.environment === "development");
  return false;
}

export function listPaymentProviders({ env = process.env, lastTests = [] } = {}) {
  const config = readConfig(env);
  const tests = new Map(lastTests.map((item) => [item.entity_key, item]));
  return PROVIDERS.map((provider) => {
    const last = tests.get(provider.id);
    let lastTest = null;
    if (last) {
      try { lastTest = JSON.parse(last.details); } catch { lastTest = null; }
    }
    return {
      id: provider.id,
      name: provider.name,
      category: provider.category,
      testMode: provider.testMode,
      configured: configured(provider.id, config[provider.id]),
      status: !configured(provider.id, config[provider.id]) ? "NOT_CONFIGURED" :
        lastTest?.ok === true ? "TEST_CONNECTED" :
        lastTest?.ok === false ? "TEST_FAILED" : "NOT_TESTED",
      lastTest
    };
  });
}

export async function testPaymentProvider(id, { env = process.env, fetchImpl = fetch } = {}) {
  const config = readConfig(env);
  const adapter = {
    btcpay: () => testBTCPayConnection(config.btcpay, { fetchImpl }),
    lnbits: () => testLNbitsConnection(config.lnbits, { fetchImpl }),
    opennode: () => testOpenNodeConnection(config.opennode, { fetchImpl })
  }[id];
  if (!adapter) return { ok: false, provider: id, errorCode: "UNKNOWN_PROVIDER" };
  if (!configured(id, config[id])) return { ok: false, provider: id, errorCode: "NOT_CONFIGURED" };
  try {
    const result = await adapter();
    return { ...result, checkedAt: new Date().toISOString() };
  } catch (error) {
    return { provider: id, ...safeFailure(error), checkedAt: new Date().toISOString() };
  }
}

export async function lookupPaymentProviderTransaction(providerId, providerReference, { env = process.env, fetchImpl = fetch } = {}) {
  if (typeof providerReference !== "string" || !providerReference.trim()) {
    return { ok: false, provider: providerId, errorCode: "PROVIDER_REFERENCE_MISSING", requestMade: false };
  }
  const config = readConfig(env);
  const adapters = {
    btcpay: () => lookupBTCPayInvoice(config.btcpay, providerReference, { fetchImpl }),
    lnbits: () => lookupLNbitsPayment(config.lnbits, providerReference, { fetchImpl }),
    opennode: () => lookupOpenNodeCharge(config.opennode, providerReference, { fetchImpl })
  };
  const adapter = adapters[providerId];
  if (!adapter) return { ok: false, provider: providerId, errorCode: "UNKNOWN_PROVIDER", requestMade: false };
  if (!configured(providerId, config[providerId])) {
    return { ok: false, provider: providerId, errorCode: "NOT_CONFIGURED", requestMade: false };
  }
  try {
    const result = await adapter();
    return { ...result, requestMade: true, checkedAt: new Date().toISOString() };
  } catch (error) {
    return { provider: providerId, ...safeFailure(error), requestMade: true, checkedAt: new Date().toISOString() };
  }
}

export const paymentProviderIds = PROVIDERS.map((provider) => provider.id);
